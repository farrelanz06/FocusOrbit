Add-Type -AssemblyName System.Drawing

$assetDir = Join-Path $PSScriptRoot "..\assets\images"
$assetDir = [System.IO.Path]::GetFullPath($assetDir)

function New-FocusOrbitBitmap([bool]$transparent, [bool]$monochrome) {
  $bitmap = [System.Drawing.Bitmap]::new(1024, 1024, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic

  if (-not $transparent) {
    $background = [System.Drawing.Drawing2D.LinearGradientBrush]::new(
      [System.Drawing.Rectangle]::new(0, 0, 1024, 1024),
      [System.Drawing.Color]::FromArgb(255, 9, 16, 40),
      [System.Drawing.Color]::FromArgb(255, 29, 38, 83),
      45
    )
    $graphics.FillRectangle($background, 0, 0, 1024, 1024)
    $background.Dispose()
    $starBrush = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(95, 166, 210, 255))
    foreach ($star in @(@(146,190,7),@(828,204,5),@(786,770,7),@(209,802,5),@(710,126,4),@(316,133,4),@(891,512,4),@(113,534,4))) {
      $graphics.FillEllipse($starBrush, $star[0], $star[1], $star[2], $star[2])
    }
    $starBrush.Dispose()
  }

  if ($monochrome) {
    $orbitColor = [System.Drawing.Color]::FromArgb(255, 255, 255, 255)
    $planetColor = [System.Drawing.Color]::FromArgb(255, 255, 255, 255)
    $moonColor = [System.Drawing.Color]::FromArgb(255, 255, 255, 255)
  } else {
    $orbitColor = [System.Drawing.Color]::FromArgb(255, 117, 215, 238)
    $planetColor = [System.Drawing.Color]::FromArgb(255, 166, 207, 255)
    $moonColor = [System.Drawing.Color]::FromArgb(255, 255, 191, 120)
  }

  $orbitPen = [System.Drawing.Pen]::new($orbitColor, 26)
  $graphics.TranslateTransform(512, 512)
  $graphics.RotateTransform(-27)
  $graphics.DrawEllipse($orbitPen, -325, -153, 650, 306)
  $graphics.ResetTransform()
  $orbitPen.Dispose()

  $planetRect = [System.Drawing.Rectangle]::new(378, 378, 268, 268)
  $planetBrush = [System.Drawing.Drawing2D.LinearGradientBrush]::new(
    $planetRect,
    $planetColor,
    $(if ($monochrome) { $planetColor } else { [System.Drawing.Color]::FromArgb(255, 91, 131, 232) }),
    45
  )
  $graphics.FillEllipse($planetBrush, $planetRect)
  $planetBrush.Dispose()

  $highlight = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(65, 255, 255, 255))
  $graphics.FillEllipse($highlight, 414, 408, 80, 80)
  $highlight.Dispose()

  $moonBrush = [System.Drawing.SolidBrush]::new($moonColor)
  $graphics.FillEllipse($moonBrush, 752, 394, 76, 76)
  $moonBrush.Dispose()

  $graphics.Dispose()
  return $bitmap
}

$icon = New-FocusOrbitBitmap $false $false
$icon.Save((Join-Path $assetDir "icon.png"), [System.Drawing.Imaging.ImageFormat]::Png)
$icon.Dispose()

$foreground = New-FocusOrbitBitmap $true $false
$foreground.Save((Join-Path $assetDir "android-icon-foreground.png"), [System.Drawing.Imaging.ImageFormat]::Png)
$foreground.Dispose()

$monochrome = New-FocusOrbitBitmap $true $true
$monochrome.Save((Join-Path $assetDir "android-icon-monochrome.png"), [System.Drawing.Imaging.ImageFormat]::Png)
$monochrome.Save((Join-Path $assetDir "splash-icon.png"), [System.Drawing.Imaging.ImageFormat]::Png)
$notification = [System.Drawing.Bitmap]::new(96, 96, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$notificationGraphics = [System.Drawing.Graphics]::FromImage($notification)
$notificationGraphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$notificationGraphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$notificationGraphics.DrawImage($monochrome, [System.Drawing.Rectangle]::new(4, 4, 88, 88))
$notificationGraphics.Dispose()
$notification.Save((Join-Path $assetDir "notification-icon.png"), [System.Drawing.Imaging.ImageFormat]::Png)
$notification.Dispose()
$monochrome.Dispose()
