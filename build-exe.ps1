$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$stage = Join-Path $root 'build-stage'
$dist = Join-Path $root 'dist'
$outExe = Join-Path $dist 'Folio.exe'

if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
New-Item -ItemType Directory -Path $stage -Force | Out-Null
New-Item -ItemType Directory -Path $dist -Force | Out-Null

$payloadDir = Join-Path $stage 'payload'
New-Item -ItemType Directory -Path $payloadDir -Force | Out-Null

$nodePath = (Get-Command node).Source
Copy-Item $nodePath (Join-Path $payloadDir 'node.exe') -Force
Copy-Item (Join-Path $root 'server.cjs') (Join-Path $payloadDir 'server.cjs') -Force
Copy-Item (Join-Path $root 'picker.ps1') (Join-Path $payloadDir 'picker.ps1') -Force
Copy-Item (Join-Path $root 'prototype') (Join-Path $payloadDir 'prototype') -Recurse -Force

$payloadZip = Join-Path $stage 'payload.zip'
Compress-Archive -Path (Join-Path $payloadDir '*') -DestinationPath $payloadZip -Force

$csSource = @"
using System;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Net.Sockets;
using System.Reflection;
using System.Threading;
using System.Windows.Forms;

static class Program {
    [STAThread]
    static void Main() {
        try {
            string appDir = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "FolioApp"
            );
            Directory.CreateDirectory(appDir);

            string marker = Path.Combine(appDir, ".version");
            string buildTag = "$(Get-Date -Format 'yyyyMMddHHmmss')";
            if (!File.Exists(marker) || File.ReadAllText(marker).Trim() != buildTag || !File.Exists(Path.Combine(appDir, "server.cjs"))) {
                string tempZip = Path.Combine(Path.GetTempPath(), "folio_payload_" + Guid.NewGuid().ToString("N") + ".zip");
                using (Stream res = Assembly.GetExecutingAssembly().GetManifestResourceStream("payload.zip"))
                using (FileStream fs = File.Create(tempZip)) {
                    res.CopyTo(fs);
                }
                using (ZipArchive archive = ZipFile.OpenRead(tempZip)) {
                    foreach (ZipArchiveEntry entry in archive.Entries) {
                        string destPath = Path.Combine(appDir, entry.FullName);
                        if (string.IsNullOrEmpty(entry.Name)) {
                            Directory.CreateDirectory(destPath);
                        } else {
                            Directory.CreateDirectory(Path.GetDirectoryName(destPath));
                            entry.ExtractToFile(destPath, true);
                        }
                    }
                }
                try { File.Delete(tempZip); } catch {}
                File.WriteAllText(marker, buildTag);
            }

            if (!IsPortOpen("127.0.0.1", 47832)) {
                var psi = new ProcessStartInfo {
                    FileName = Path.Combine(appDir, "node.exe"),
                    Arguments = "server.cjs",
                    WorkingDirectory = appDir,
                    UseShellExecute = false,
                    CreateNoWindow = true,
                    WindowStyle = ProcessWindowStyle.Hidden
                };
                psi.EnvironmentVariables["FOLIO_PORT"] = "47832";
                Process.Start(psi);

                for (int i = 0; i < 30; i++) {
                    if (IsPortOpen("127.0.0.1", 47832)) break;
                    Thread.Sleep(150);
                }
            }

            Process.Start(new ProcessStartInfo("http://127.0.0.1:47832") { UseShellExecute = true });
        } catch (Exception ex) {
            MessageBox.Show("Could not start Folio:\n" + ex.Message, "Folio", MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
    }

    static bool IsPortOpen(string host, int port) {
        try {
            using (var client = new TcpClient()) {
                var res = client.BeginConnect(host, port, null, null);
                bool ok = res.AsyncWaitHandle.WaitOne(TimeSpan.FromMilliseconds(200));
                if (!ok) return false;
                client.EndConnect(res);
                return true;
            }
        } catch {
            return false;
        }
    }
}
"@

$csPath = Join-Path $stage 'FolioLauncher.cs'
Set-Content -Path $csPath -Value $csSource -Encoding UTF8

# Build a clean Win32 .ico wrapping icon.png (Vista+ PNG-in-ICO)
$icoPath = Join-Path $stage 'app.ico'
$pngBytes = [System.IO.File]::ReadAllBytes((Join-Path $root 'icon.png'))
$fs = [System.IO.File]::Create($icoPath)
$bw = New-Object System.IO.BinaryWriter($fs)
$bw.Write([UInt16]0)   # Reserved
$bw.Write([UInt16]1)   # Type: Icon
$bw.Write([UInt16]1)   # Image count
$bw.Write([Byte]0)     # Width (0 = 256 / PNG)
$bw.Write([Byte]0)     # Height
$bw.Write([Byte]0)     # Color count
$bw.Write([Byte]0)     # Reserved
$bw.Write([UInt16]1)   # Color planes
$bw.Write([UInt16]32)  # Bits per pixel
$bw.Write([UInt32]$pngBytes.Length)
$bw.Write([UInt32]22)  # Offset of image data (6 + 16)
$bw.Write($pngBytes)
$bw.Close()
$fs.Close()

$csc = 'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe'
Write-Host "Compiling $outExe ..."
& $csc /nologo /target:winexe /optimize+ /win32icon:"$icoPath" /out:"$outExe" /reference:System.Windows.Forms.dll /reference:System.IO.Compression.dll /reference:System.IO.Compression.FileSystem.dll /resource:"$payloadZip,payload.zip" "$csPath"
if ($LASTEXITCODE -ne 0 -or -not (Test-Path $outExe)) {
    throw "csc.exe failed with exit code $LASTEXITCODE"
}

Remove-Item $stage -Recurse -Force
$sizeMB = [Math]::Round((Get-Item $outExe).Length / 1MB, 2)
Write-Host "Successfully built $outExe ($sizeMB MB)"
