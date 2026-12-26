param(
  [ValidateSet('files', 'folder')]
  [string]$Kind = 'files'
)

Add-Type -AssemblyName System.Windows.Forms
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
using System.Windows.Forms;

public class FolioWin32 {
    [DllImport("user32.dll")]
    public static extern IntPtr GetForegroundWindow();

    [DllImport("user32.dll")]
    public static extern bool SetProcessDPIAware();

    [DllImport("user32.dll")]
    public static extern IntPtr SetThreadDpiAwarenessContext(IntPtr dpiContext);

    public static readonly IntPtr PER_MONITOR_V2 = new IntPtr(-4);
}

public class FolioOwnerWindow : IWin32Window {
    private readonly IntPtr _hwnd;
    public FolioOwnerWindow(IntPtr hwnd) { _hwnd = hwnd; }
    public IntPtr Handle { get { return _hwnd; } }
}

[ComImport, Guid("DC1C5A9C-E88A-4dde-A5A1-60F82A20AEF7")]
public class FileOpenDialogCom {}

[ComImport, Guid("d57c7288-d4ad-4768-be02-9d969532d960"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IFileOpenDialog {
    [PreserveSig] int Show([In] IntPtr hwndOwner);
    void SetFileTypes();
    void SetFileTypeIndex();
    void GetFileTypeIndex();
    void Advise();
    void Unadvise();
    void SetOptions([In] uint fos);
    void GetOptions(out uint fos);
    void SetDefaultFolder();
    void SetFolder();
    void GetFolder();
    void GetCurrentSelection();
    void SetFileName([In, MarshalAs(UnmanagedType.LPWStr)] string pszName);
    void GetFileName();
    void SetTitle([In, MarshalAs(UnmanagedType.LPWStr)] string pszTitle);
    void SetOkButtonLabel();
    void SetFileNameLabel();
    void GetResult([MarshalAs(UnmanagedType.Interface)] out IShellItem ppsi);
}

[ComImport, Guid("43826d1e-e718-42ee-bc55-a1e261c37bfe"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IShellItem {
    void BindToHandler();
    void GetParent();
    void GetDisplayName([In] uint sigdnName, [MarshalAs(UnmanagedType.LPWStr)] out string ppszName);
}

public static class FolioNativePicker {
    public static string PickFolder(IntPtr owner) {
        var dlg = (IFileOpenDialog)new FileOpenDialogCom();
        uint opts;
        dlg.GetOptions(out opts);
        // FOS_PICKFOLDERS (0x20) | FOS_FORCEFILESYSTEM (0x40) | FOS_PATHMUSTEXIST (0x800)
        dlg.SetOptions(opts | 0x20u | 0x40u | 0x800u);
        dlg.SetTitle("Choose a folder");
        int hr = dlg.Show(owner);
        if (hr != 0) return null;
        IShellItem item;
        dlg.GetResult(out item);
        string path;
        // SIGDN_FILESYSPATH = 0x80058000
        item.GetDisplayName(0x80058000u, out path);
        return path;
    }
}
"@ -ReferencedAssemblies System.Windows.Forms

[FolioWin32]::SetProcessDPIAware() | Out-Null
[FolioWin32]::SetThreadDpiAwarenessContext([FolioWin32]::PER_MONITOR_V2) | Out-Null
[System.Windows.Forms.Application]::EnableVisualStyles()

$hwnd = [FolioWin32]::GetForegroundWindow()

if ($Kind -eq 'folder') {
    $selected = [FolioNativePicker]::PickFolder($hwnd)
    if ($selected) {
        ConvertTo-Json -Compress $selected
    } else {
        'null'
    }
} else {
    $dlg = New-Object System.Windows.Forms.OpenFileDialog
    $dlg.Multiselect = $true
    $dlg.Title = 'Add files to Folio'
    $owner = New-Object FolioOwnerWindow($hwnd)
    $res = if ($hwnd -ne [IntPtr]::Zero) { $dlg.ShowDialog($owner) } else { $dlg.ShowDialog() }
    if ($res -eq [System.Windows.Forms.DialogResult]::OK) {
        ConvertTo-Json -Compress @($dlg.FileNames)
    } else {
        '[]'
    }
}
