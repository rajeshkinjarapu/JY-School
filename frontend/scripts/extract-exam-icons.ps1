$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$srcPath = 'C:\Users\SRI\.gemini\antigravity\brain\c7351350-7dc9-42a7-b7cc-1475741e0319\.user_uploaded\media_1797499189292_ef3100aa.jpg'
$outDir  = 'd:\JY School\JY-School-main\frontend\public\exam-icons'

if (-not (Test-Path $srcPath)) {
  Write-Error "Source image not found: $srcPath"
  exit 1
}

if (-not (Test-Path $outDir)) {
  New-Item -ItemType Directory -Path $outDir -Force | Out-Null
}

$names = @(
  'exam-streams', 'admit-card', 'question-papers',
  'marks-upload', 'results-ranks', 'progress-card',
  'send-marks-sms', 'status-overview', 'exam-settings'
)

function Get-ContiguousBands {
  param([bool[]]$flags, [int]$minLen)
  $bands = New-Object System.Collections.ArrayList
  $start = -1
  for ($i = 0; $i -lt $flags.Length; $i++) {
    if ($flags[$i] -and $start -eq -1) {
      $start = $i
    } elseif (-not $flags[$i] -and $start -ne -1) {
      if (($i - $start) -ge $minLen) {
        $endIdx = [int]($i - 1)
        [void]$bands.Add([PSCustomObject]@{ Start = [int]$start; End = $endIdx })
      }
      $start = -1
    }
  }
  if ($start -ne -1 -and ($flags.Length - $start) -ge $minLen) {
    $lastIdx = [int]($flags.Length - 1)
    [void]$bands.Add([PSCustomObject]@{ Start = [int]$start; End = $lastIdx })
  }
  return ,$bands
}

$bmp = New-Object System.Drawing.Bitmap($srcPath)
try {
  $W = [int]$bmp.Width
  $H = [int]$bmp.Height
  Write-Host "Loaded Exam Image 2: ${W}x${H}"

  # Step 1: Detect 3 horizontal card rows (ignoring white gutters)
  $rowHasCard = New-Object bool[] $H
  for ($y = 0; $y -lt $H; $y++) {
    $count = 0
    for ($x = 0; $x -lt $W; $x += 3) {
      $c = $bmp.GetPixel($x, $y)
      if ($c.R -lt 246 -or $c.G -lt 246 -or $c.B -lt 246) {
        $count++
        if ($count -ge 10) {
          $rowHasCard[$y] = $true
          break
        }
      }
    }
  }

  $gridTop = 0
  $gridBot = $H - 1
  for ($y = 0; $y -lt $H; $y++) { if ($rowHasCard[$y]) { $gridTop = $y; break } }
  for ($y = $H - 1; $y -ge 0; $y--) { if ($rowHasCard[$y]) { $gridBot = $y; break } }

  $rowBands = Get-ContiguousBands -flags $rowHasCard -minLen ([int](($gridBot - $gridTop) * 0.18))
  if ($rowBands.Count -ne 3) {
    $rowBands = New-Object System.Collections.ArrayList
    $rowStep = ($gridBot - $gridTop + 1) / 3.0
    for ($ri = 0; $ri -lt 3; $ri++) {
      $rStart = [int]($gridTop + ($ri * $rowStep))
      $rEnd   = [int]($gridTop + (($ri + 1) * $rowStep) - 1)
      [void]$rowBands.Add([PSCustomObject]@{ Start = $rStart; End = $rEnd })
    }
  }

  $cardIndex = 0
  foreach ($rb in $rowBands) {
    $ry1 = [int]$rb.Start
    $ry2 = [int]$rb.End

    # Step 2: Detect 3 card columns in this row
    $colHasCard = New-Object bool[] $W
    $sampleTop = [int]($ry1 + (($ry2 - $ry1) * 0.22))
    $sampleBot = [int]($ry1 + (($ry2 - $ry1) * 0.78))
    for ($x = 0; $x -lt $W; $x++) {
      $count = 0
      for ($y = $sampleTop; $y -le $sampleBot; $y += 3) {
        $c = $bmp.GetPixel($x, $y)
        if ($c.R -lt 246 -or $c.G -lt 246 -or $c.B -lt 246) {
          $count++
          if ($count -ge 6) {
            $colHasCard[$x] = $true
            break
          }
        }
      }
    }

    $gridLeft = 0
    $gridRight = $W - 1
    for ($x = 0; $x -lt $W; $x++) { if ($colHasCard[$x]) { $gridLeft = $x; break } }
    for ($x = $W - 1; $x -ge 0; $x--) { if ($colHasCard[$x]) { $gridRight = $x; break } }

    $colBands = Get-ContiguousBands -flags $colHasCard -minLen ([int](($gridRight - $gridLeft) * 0.18))
    if ($colBands.Count -ne 3) {
      $colBands = New-Object System.Collections.ArrayList
      $cellW = ($gridRight - $gridLeft + 1) / 3.0
      for ($ci = 0; $ci -lt 3; $ci++) {
        $xStart = [int]($gridLeft + ($ci * $cellW))
        $xEnd   = [int]($gridLeft + (($ci + 1) * $cellW) - 1)
        [void]$colBands.Add([PSCustomObject]@{ Start = $xStart; End = $xEnd })
      }
    }

    foreach ($cb in $colBands) {
      if ($cardIndex -ge $names.Count) { break }
      $name = $names[$cardIndex]
      $cardIndex++

      $cx1 = [int]$cb.Start
      $cx2 = [int]$cb.End
      $cw  = [int]($cx2 - $cx1 + 1)
      $ch  = [int]($ry2 - $ry1 + 1)

      # Sample pastel background color from safe interior points (left-bottom margin & mid-bottom)
      $bgX = [int]($cx1 + [Math]::Max(10, [int]($cw * 0.08)))
      $bgY = [int]($ry2 - [Math]::Max(10, [int]($ch * 0.10)))
      $bgC = $bmp.GetPixel($bgX, $bgY)
      $bgR = [int]$bgC.R
      $bgG = [int]$bgC.G
      $bgB = [int]$bgC.B

      # Scan vertical gap column (x = 50%..63% of card) separating left title text from right 3D illustration
      $scanX1 = [int]($cx1 + ($cw * 0.50))
      $scanX2 = [int]($cx1 + ($cw * 0.63))
      $scanY1 = [int]($ry1 + ($ch * 0.36))
      $scanY2 = [int]($ry1 + ($ch * 0.90))
      $splitX = [int]($cx1 + ($cw * 0.57))
      $bestFg = 999999

      for ($x = $scanX1; $x -le $scanX2; $x++) {
        $fgCount = 0
        for ($y = $scanY1; $y -le $scanY2; $y++) {
          $px = $bmp.GetPixel($x, $y)
          $dr = [int]$px.R - $bgR
          $dg = [int]$px.G - $bgG
          $db = [int]$px.B - $bgB
          $dist = [Math]::Sqrt($dr*$dr + $dg*$dg + $db*$db)
          if ($dist -gt 24) { $fgCount++ }
        }
        if ($fgCount -lt $bestFg) {
          $bestFg = $fgCount
          $splitX = $x
        }
      }

      # Scan horizontal gap row (y = 22%..34% of card) below top-right badge pill and above 3D illustration
      $gapY1 = [int]($ry1 + ($ch * 0.22))
      $gapY2 = [int]($ry1 + ($ch * 0.34))
      $gapX1 = [int]($splitX + 4)
      $gapX2 = [int]($cx2 - ($cw * 0.04))
      $splitY = [int]($ry1 + ($ch * 0.27))
      $bestRowFg = 999999

      for ($y = $gapY1; $y -le $gapY2; $y++) {
        $fgCount = 0
        for ($x = $gapX1; $x -le $gapX2; $x++) {
          $px = $bmp.GetPixel($x, $y)
          $dr = [int]$px.R - $bgR
          $dg = [int]$px.G - $bgG
          $db = [int]$px.B - $bgB
          $dist = [Math]::Sqrt($dr*$dr + $dg*$dg + $db*$db)
          if ($dist -gt 24) { $fgCount++ }
        }
        if ($fgCount -lt $bestRowFg) {
          $bestRowFg = $fgCount
          $splitY = $y
        }
      }

      $cropX = [int]($splitX + 2)
      $cropY = [int]($splitY + 2)
      $cropRight = [int]($cx2 - [Math]::Max(4, [int]($cw * 0.025)))
      $cropBot   = [int]($ry2 - [Math]::Max(4, [int]($ch * 0.03)))
      $cropW = [Math]::Max(24, ($cropRight - $cropX + 1))
      $cropH = [Math]::Max(24, ($cropBot - $cropY + 1))

      $cropBmp = New-Object System.Drawing.Bitmap($cropW, $cropH, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
      $gCrop = [System.Drawing.Graphics]::FromImage($cropBmp)
      $destRect = New-Object System.Drawing.Rectangle(0, 0, $cropW, $cropH)
      $srcRect  = New-Object System.Drawing.Rectangle($cropX, $cropY, $cropW, $cropH)
      $gCrop.DrawImage($bmp, $destRect, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)
      $gCrop.Dispose()

      # Sample top-left & bottom-left of cropped illustration box for accurate pastel background color
      $samplePx = $cropBmp.GetPixel(2, 2)
      $localBgR = [int]$samplePx.R
      $localBgG = [int]$samplePx.G
      $localBgB = [int]$samplePx.B

      # Edge-connected BFS flood fill to strip pastel card background while preserving interior white paper/highlights
      $visited = New-Object bool[] ($cropW * $cropH)
      $queue = New-Object 'System.Collections.Generic.Queue[int]'

      for ($x = 0; $x -lt $cropW; $x++) {
        $queue.Enqueue($x)
        $visited[$x] = $true
        $botIdx = [int](($cropH - 1) * $cropW + $x)
        $queue.Enqueue($botIdx)
        $visited[$botIdx] = $true
      }
      for ($y = 1; $y -lt ($cropH - 1); $y++) {
        $leftIdx = [int]($y * $cropW)
        $queue.Enqueue($leftIdx)
        $visited[$leftIdx] = $true
        $rightIdx = [int]($y * $cropW + ($cropW - 1))
        $queue.Enqueue($rightIdx)
        $visited[$rightIdx] = $true
      }

      while ($queue.Count -gt 0) {
        $idx = $queue.Dequeue()
        $py = [int]([Math]::Floor($idx / $cropW))
        $px = [int]($idx - ($py * $cropW))

        $pixel = $cropBmp.GetPixel($px, $py)
        $dr1 = [int]$pixel.R - $localBgR
        $dg1 = [int]$pixel.G - $localBgG
        $db1 = [int]$pixel.B - $localBgB
        $distLocal = [Math]::Sqrt($dr1*$dr1 + $dg1*$dg1 + $db1*$db1)

        $dr2 = [int]$pixel.R - $bgR
        $dg2 = [int]$pixel.G - $bgG
        $db2 = [int]$pixel.B - $bgB
        $distCard = [Math]::Sqrt($dr2*$dr2 + $dg2*$dg2 + $db2*$db2)

        $dist = [Math]::Min($distLocal, $distCard)
        $isNearWhite = ($pixel.R -ge 248 -and $pixel.G -ge 248 -and $pixel.B -ge 248)

        if ($dist -le 28 -or $isNearWhite) {
          $cropBmp.SetPixel($px, $py, [System.Drawing.Color]::FromArgb(0, $pixel.R, $pixel.G, $pixel.B))

          if ($px -gt 0) {
            $n = $idx - 1
            if (-not $visited[$n]) { $visited[$n] = $true; $queue.Enqueue($n) }
          }
          if ($px -lt ($cropW - 1)) {
            $n = $idx + 1
            if (-not $visited[$n]) { $visited[$n] = $true; $queue.Enqueue($n) }
          }
          if ($py -gt 0) {
            $n = $idx - $cropW
            if (-not $visited[$n]) { $visited[$n] = $true; $queue.Enqueue($n) }
          }
          if ($py -lt ($cropH - 1)) {
            $n = $idx + $cropW
            if (-not $visited[$n]) { $visited[$n] = $true; $queue.Enqueue($n) }
          }
        } elseif ($dist -le 42) {
          $alphaCalc = [int]((($dist - 28) / 14.0) * 255)
          $alphaClamped = [Math]::Max(36, $alphaCalc)
          $alpha = [Math]::Min(255, $alphaClamped)
          $cropBmp.SetPixel($px, $py, [System.Drawing.Color]::FromArgb($alpha, $pixel.R, $pixel.G, $pixel.B))
        }
      }

      # Tight crop opaque pixels
      $minX = $cropW; $minY = $cropH; $maxX = -1; $maxY = -1
      for ($y = 0; $y -lt $cropH; $y++) {
        for ($x = 0; $x -lt $cropW; $x++) {
          if ($cropBmp.GetPixel($x, $y).A -gt 20) {
            if ($x -lt $minX) { $minX = $x }
            if ($x -gt $maxX) { $maxX = $x }
            if ($y -lt $minY) { $minY = $y }
            if ($y -gt $maxY) { $maxY = $y }
          }
        }
      }

      if ($maxX -le $minX -or $maxY -le $minY) {
        $minX = 0; $minY = 0; $maxX = $cropW - 1; $maxY = $cropH - 1
      }

      $tightW = [int]($maxX - $minX + 1)
      $tightH = [int]($maxY - $minY + 1)

      # Normalize to crisp 220x220 transparent PNG
      $outSize = 220
      $pad = 8
      $targetBox = $outSize - ($pad * 2)
      $scaleX = $targetBox / [double]$tightW
      $scaleY = $targetBox / [double]$tightH
      $scale  = [Math]::Min($scaleX, $scaleY)
      $drawW = [int][Math]::Round($tightW * $scale)
      $drawH = [int][Math]::Round($tightH * $scale)
      $drawX = [int](($outSize - $drawW) / 2)
      $drawY = [int](($outSize - $drawH) / 2)

      $outBmp = New-Object System.Drawing.Bitmap($outSize, $outSize, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
      $gOut = [System.Drawing.Graphics]::FromImage($outBmp)
      $gOut.Clear([System.Drawing.Color]::Transparent)
      $gOut.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $gOut.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
      $gOut.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
      $outDest = New-Object System.Drawing.Rectangle($drawX, $drawY, $drawW, $drawH)
      $outSrc  = New-Object System.Drawing.Rectangle($minX, $minY, $tightW, $tightH)
      $gOut.DrawImage($cropBmp, $outDest, $outSrc, [System.Drawing.GraphicsUnit]::Pixel)
      $gOut.Dispose()

      $outFile = Join-Path $outDir "$name.png"
      $outBmp.Save($outFile, [System.Drawing.Imaging.ImageFormat]::Png)
      $outBmp.Dispose()
      $cropBmp.Dispose()

      Write-Host "Extracted: $name.png (${tightW}x${tightH} -> 220x220)"
    }
  }
} finally {
  $bmp.Dispose()
}

Write-Host "Done! All 9 examination illustrations extracted to $outDir"
