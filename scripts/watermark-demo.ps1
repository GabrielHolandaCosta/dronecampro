# Refresh the two shared watermark layers and the catalog's demo previews.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
Push-Location (Join-Path $PSScriptRoot '..')
try {
    $photos = (Resolve-Path 'src/photos').Path
    $sources = node --input-type=module -e "import {seed} from './src/seed.mjs'; console.log(JSON.stringify([...new Set(seed.photos.map(photo => photo.original.split('/').pop()))]));" | ConvertFrom-Json
    $tile = [System.Drawing.Bitmap]::new(480, 224)
    $badge = [System.Drawing.Bitmap]::new(660, 160)
    $white = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(231,255,255,255))
    $lime = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(235,199,239,80))
    $light = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(60,255,255,255))
    $shadow = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(52,5,13,10))
    $plate = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(120,12,21,16))
    $patternFont = [System.Drawing.Font]::new('Arial', 24, 'Bold', 'Pixel')
    $brandFont = [System.Drawing.Font]::new('Arial', 53, 'Bold', 'Pixel')
    $captionFont = [System.Drawing.Font]::new('Arial', 24, 'Bold', 'Pixel')
    $center = [System.Drawing.StringFormat]::new()
    $center.Alignment = 'Center'

    $graphics = [System.Drawing.Graphics]::FromImage($tile)
    $graphics.TextRenderingHint = 'AntiAliasGridFit'
    $graphics.TranslateTransform(240, 112)
    $graphics.RotateTransform(-19)
    $graphics.DrawString('DRONECAMPRO  /  PRÉVIA', $patternFont, $shadow, 1, 1, $center)
    $graphics.DrawString('DRONECAMPRO  /  PRÉVIA', $patternFont, $light, 0, 0, $center)
    $graphics.Dispose()
    $tile.Save((Join-Path $photos 'watermark-tile.png'), 'Png')

    $graphics = [System.Drawing.Graphics]::FromImage($badge)
    $graphics.SmoothingMode = 'AntiAlias'
    $graphics.TextRenderingHint = 'AntiAliasGridFit'
    $shape = [System.Drawing.Drawing2D.GraphicsPath]::new()
    $shape.AddArc(8, 8, 40, 40, 180, 90)
    $shape.AddArc(612, 8, 40, 40, 270, 90)
    $shape.AddArc(612, 112, 40, 40, 0, 90)
    $shape.AddArc(8, 112, 40, 40, 90, 90)
    $shape.CloseFigure()
    $graphics.FillPath($plate, $shape)
    $graphics.DrawString('DRONECAMPRO', $brandFont, $white, 330, 34, $center)
    $graphics.FillRectangle($lime, 290, 24, 80, 4)
    $graphics.DrawString('USO MEDIANTE AUTORIZAÇÃO  ·  LEI 9.610/98', $captionFont, $white, 330, 103, $center)
    $graphics.Dispose()
    $shape.Dispose()
    $badge.Save((Join-Path $photos 'watermark-signature.png'), 'Png')

    $encoder = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object MimeType -eq 'image/jpeg'
    $options = [System.Drawing.Imaging.EncoderParameters]::new(1)
    $options.Param[0] = [System.Drawing.Imaging.EncoderParameter]::new([System.Drawing.Imaging.Encoder]::Quality, [long]82)
    foreach ($file in $sources) {
        $source = [System.Drawing.Image]::FromFile((Join-Path $photos $file))
        $scale = [Math]::Min(1, 1200 / [Math]::Max($source.Width, $source.Height))
        $w = [int]($source.Width * $scale)
        $h = [int]($source.Height * $scale)
        $preview = [System.Drawing.Bitmap]::new($w, $h)
        $graphics = [System.Drawing.Graphics]::FromImage($preview)
        $graphics.InterpolationMode = 'HighQualityBicubic'
        $graphics.Clear([System.Drawing.Color]::White)
        $graphics.DrawImage($source, 0, 0, $w, $h)
        $tileWidth = [Math]::Min($w * 0.46, $h * 0.94)
        $tileHeight = $tileWidth * $tile.Height / $tile.Width
        $row = 0
        for ($y = -$tileHeight / 3; $y -lt $h; $y += $tileHeight) {
            $offset = ($row % 2) * $tileWidth / 2
            for ($x = -$offset; $x -lt $w; $x += $tileWidth) {
                $graphics.DrawImage($tile, [single]$x, [single]$y, [single]$tileWidth, [single]$tileHeight)
            }
            $row++
        }
        $badgeWidth = [Math]::Min($w * 0.64, $h * 1.7)
        $badgeHeight = $badgeWidth * $badge.Height / $badge.Width
        $graphics.DrawImage($badge, [single](($w-$badgeWidth)/2), [single](($h-$badgeHeight)/2), [single]$badgeWidth, [single]$badgeHeight)
        $outName = 'preview-' + [IO.Path]::GetFileNameWithoutExtension($file) + '.jpg'
        $preview.Save((Join-Path $photos $outName), $encoder, $options)
        $graphics.Dispose()
        $preview.Dispose()
        $source.Dispose()
    }
    $tile.Dispose()
    $badge.Dispose()
} finally {
    Pop-Location
}
