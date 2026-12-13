param(
    [string]$PrinterName = 'Xprinter XP-80'
)

$ErrorActionPreference = 'Stop'

Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;

public static class UnivueRawPrinter
{
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    public class DOC_INFO_1
    {
        [MarshalAs(UnmanagedType.LPWStr)] public string pDocName;
        [MarshalAs(UnmanagedType.LPWStr)] public string pOutputFile;
        [MarshalAs(UnmanagedType.LPWStr)] public string pDataType;
    }

    [DllImport("winspool.drv", EntryPoint = "OpenPrinterW", SetLastError = true, CharSet = CharSet.Unicode)]
    private static extern bool OpenPrinter(string printerName, out IntPtr printerHandle, IntPtr defaults);

    [DllImport("winspool.drv", SetLastError = true)]
    private static extern bool ClosePrinter(IntPtr printerHandle);

    [DllImport("winspool.drv", EntryPoint = "StartDocPrinterW", SetLastError = true, CharSet = CharSet.Unicode)]
    private static extern int StartDocPrinter(IntPtr printerHandle, int level, [In] DOC_INFO_1 documentInfo);

    [DllImport("winspool.drv", SetLastError = true)]
    private static extern bool EndDocPrinter(IntPtr printerHandle);

    [DllImport("winspool.drv", SetLastError = true)]
    private static extern bool StartPagePrinter(IntPtr printerHandle);

    [DllImport("winspool.drv", SetLastError = true)]
    private static extern bool EndPagePrinter(IntPtr printerHandle);

    [DllImport("winspool.drv", SetLastError = true)]
    private static extern bool WritePrinter(IntPtr printerHandle, IntPtr bytes, int count, out int written);

    public static void Print(string printerName, byte[] payload)
    {
        IntPtr printerHandle;
        if (!OpenPrinter(printerName, out printerHandle, IntPtr.Zero))
            throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());

        IntPtr unmanagedBytes = IntPtr.Zero;
        bool documentStarted = false;
        bool pageStarted = false;

        try
        {
            var info = new DOC_INFO_1 {
                pDocName = "UNIVUE centered receipt",
                pOutputFile = null,
                pDataType = "RAW"
            };

            if (StartDocPrinter(printerHandle, 1, info) == 0)
                throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());
            documentStarted = true;

            if (!StartPagePrinter(printerHandle))
                throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());
            pageStarted = true;

            unmanagedBytes = Marshal.AllocCoTaskMem(payload.Length);
            Marshal.Copy(payload, 0, unmanagedBytes, payload.Length);

            int written;
            if (!WritePrinter(printerHandle, unmanagedBytes, payload.Length, out written) || written != payload.Length)
                throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());
        }
        finally
        {
            if (unmanagedBytes != IntPtr.Zero) Marshal.FreeCoTaskMem(unmanagedBytes);
            if (pageStarted) EndPagePrinter(printerHandle);
            if (documentStarted) EndDocPrinter(printerHandle);
            ClosePrinter(printerHandle);
        }
    }
}
'@

$printer = Get-Printer -Name $PrinterName -ErrorAction Stop
if ($printer.PrinterStatus -ne 'Normal') {
    throw "Printer '$PrinterName' is not ready: $($printer.PrinterStatus)"
}

$payload = [System.Collections.Generic.List[byte]]::new()
$encoding = [System.Text.Encoding]::GetEncoding(437)

function Add-Command([byte[]]$Command) {
    $payload.AddRange($Command)
}

function Add-ReceiptText([string]$Text) {
    $payload.AddRange($encoding.GetBytes($Text))
}

# Initialize the ESC/POS printer and center all receipt content.
Add-Command ([byte[]](0x1B, 0x40))
Add-Command ([byte[]](0x1B, 0x61, 0x01))

# Large bold title.
Add-Command ([byte[]](0x1B, 0x45, 0x01))
Add-Command ([byte[]](0x1D, 0x21, 0x11))
Add-ReceiptText "UNIVUE`n"
Add-Command ([byte[]](0x1D, 0x21, 0x00))
Add-Command ([byte[]](0x1B, 0x45, 0x00))

Add-ReceiptText "NU Baliwag - Bulldogs Exchange`n"
Add-ReceiptText "----------------------------------------`n"
Add-ReceiptText "PRINTER CONNECTION TEST`n`n"
Add-ReceiptText "Xprinter XP-80 is connected.`n"
Add-ReceiptText "Receipt alignment is centered.`n"
Add-ReceiptText "Laptop printing is working.`n`n"
Add-ReceiptText "December 12, 2026`n"
Add-ReceiptText "----------------------------------------`n"

Add-Command ([byte[]](0x1B, 0x45, 0x01))
Add-ReceiptText "TEST SUCCESSFUL`n"
Add-Command ([byte[]](0x1B, 0x45, 0x00))
Add-ReceiptText "`n`n`n"

[UnivueRawPrinter]::Print($PrinterName, $payload.ToArray())
Write-Output "Centered ESC/POS receipt sent to $PrinterName."
