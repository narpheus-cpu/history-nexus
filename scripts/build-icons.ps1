$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$iconRoot19 = Split-Path -Parent $PSScriptRoot
# Same font-independent geometry as favicon.svg, rasterized at each target size.
function Export-NexusIcon19([int]$size, [string]$name) {
    $bitmap = [Drawing.Bitmap]::new($size, $size)
    $graphics = [Drawing.Graphics]::FromImage($bitmap)
    $graphics.SmoothingMode = [Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $graphics.Clear([Drawing.Color]::Transparent)
    $graphics.ScaleTransform($size / 64.0, $size / 64.0)
    $tile = [Drawing.Drawing2D.GraphicsPath]::new()
    $tile.AddArc(0, 0, 28, 28, 180, 90)
    $tile.AddArc(36, 0, 28, 28, 270, 90)
    $tile.AddArc(36, 36, 28, 28, 0, 90)
    $tile.AddArc(0, 36, 28, 28, 90, 90)
    $tile.CloseFigure()
    $orange = [Drawing.SolidBrush]::new([Drawing.ColorTranslator]::FromHtml('#e65a08'))
    $white = [Drawing.Pen]::new([Drawing.Color]::White, 6)
    $white.LineJoin = [Drawing.Drawing2D.LineJoin]::Miter
    $graphics.FillPath($orange, $tile)
    $graphics.DrawEllipse($white, 12, 14, 20, 20)
    $graphics.DrawLine($white, 48, 12, 48, 37)
    $graphics.DrawLine($white, 35, 20, 48, 20)
    $graphics.DrawLine($white, 35, 30, 48, 30)
    $letter = [Drawing.Drawing2D.GraphicsPath]::new()
    $letter.AddLines([Drawing.PointF[]]@([Drawing.PointF]::new(15, 45), [Drawing.PointF]::new(48, 45), [Drawing.PointF]::new(48, 57)))
    $graphics.DrawPath($white, $letter)
    $stream = [IO.MemoryStream]::new()
    $bitmap.Save($stream, [Drawing.Imaging.ImageFormat]::Png)
    $bytes = $stream.ToArray()
    if ($name) { [IO.File]::WriteAllBytes((Join-Path $iconRoot19 $name), $bytes) }
    $stream.Dispose(); $letter.Dispose(); $white.Dispose(); $orange.Dispose(); $tile.Dispose(); $graphics.Dispose(); $bitmap.Dispose()
    return ,$bytes
}
$frames19 = @(16, 32, 48) | ForEach-Object { @{ Size = $_; Bytes = (Export-NexusIcon19 $_ $(if ($_ -eq 32) { 'favicon-32.png' } else { '' })) } }
$ico19 = [IO.MemoryStream]::new()
$writer19 = [IO.BinaryWriter]::new($ico19)
$writer19.Write([UInt16]0); $writer19.Write([UInt16]1); $writer19.Write([UInt16]$frames19.Count)
$offset19 = 6 + 16 * $frames19.Count
foreach ($frame19 in $frames19) {
    $writer19.Write([byte]$frame19.Size); $writer19.Write([byte]$frame19.Size)
    $writer19.Write([UInt16]0); $writer19.Write([UInt16]1); $writer19.Write([UInt16]32)
    $writer19.Write([UInt32]$frame19.Bytes.Length); $writer19.Write([UInt32]$offset19)
    $offset19 += $frame19.Bytes.Length
}
foreach ($frame19 in $frames19) { $writer19.Write([byte[]]$frame19.Bytes) }
[IO.File]::WriteAllBytes((Join-Path $iconRoot19 'favicon.ico'), $ico19.ToArray())
$writer19.Dispose(); $ico19.Dispose()
$null = Export-NexusIcon19 180 'apple-touch-icon.png'
$null = Export-NexusIcon19 192 'icon-192.png'
$null = Export-NexusIcon19 512 'icon-512.png'
Write-Output 'Built orange Hangul favicon, ICO frames and install icons.'
