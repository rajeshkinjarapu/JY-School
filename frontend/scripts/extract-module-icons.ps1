$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$srcPath = 'C:\Users\SRI\.gemini\antigravity\brain\c7351350-7dc9-42a7-b7cc-1475741e0319\.user_uploaded\media_1797488751492_ceb5c7b9.jpg'
$outDir  = 'd:\JY School\JY-School-main\frontend\public\module-icons'

if (-not (Test-Path $srcPath)) {
  Write-Error "Source image not found: $srcPath"
  exit 1
}

if (-not (Test-Path $outDir)) {
  New-Item -ItemType Directory -Path $outDir -Force | Out-Null
}

$names = @(
  'admissions', 'students', 'attendance', 'fee-details', 'examinations', 'timetable', 'question-bank',
  'staff-hr', 'gate-pass', 'transport', 'hostel', 'finance', 'reports', 'settings'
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
        $endIdx = $i - 1
        [void]$bands.Add(@($start, $endIdx))
      }
      $start = -1
    }
  }
  if ($start -ne -1 -and ($flags.Length - $start) -ge $minLen) {
    $lastIdx = $flags.Length - 1
    [void]$bands.Add(@($start, $lastIdx))
  }
  return ,$bands
}

$bmp = New-Object System.Drawing.Bitmap($srcPath)
try {
  $W = $bmp.Width
  $H = $bmp.Height
  Write-Host "Loaded Image 2: ${W}x${H}"

  # Step 1: Detect outer bounding box of all cards (ignoring white page margins)
  $rowHasCard = New-Object bool[] $H
  for ($y = 0; $y -lt $H; $y++) {
    $count = 0
    for ($x = 0; $x -lt $W; $x += 3) {
      $c = $bmp.GetPixel($x, $y)
      if ($c.R -lt 245 -or $c.G -lt 245 -or $c.B -lt 245) {
        $count++
        if ($count -ge 8) {
          $rowHasCard[$y] = $true
          break
        }
      }
    }
  }

  $gridTop = 0; $gridBot = $H - 1
  for ($y = 0; $y -lt $H; $y++) { if ($rowHasCard[$y]) { $gridTop = $y; break } }
  for ($y = $H - 1; $y -ge 0; $y--) { if ($rowHasCard[$y]) { $gridBot = $y; break } }

  $rowBands = Get-ContiguousBands -flags $rowHasCard -minLen ([int](($gridBot - $gridTop) * 0.25))
  if ($rowBands.Count -ne 2) {
    $midY = [int](($gridTop + $gridBot) / 2)
    $r1End = $midY - 2
    $r2Start = $midY + 2
    $rowBands = New-Object System.Collections.ArrayList
    [void]$rowBands.Add(@($gridTop, $r1End))
    [void]$rowBands.Add(@($r2Start, $gridBot))
  }

  $cardIndex = 0
  foreach ($rb in $rowBands) {
    $ry1 = [int]$rb[0]
    $ry2 = [int]$rb[1]

    $colHasCard = New-Object bool[] $W
    $sampleTop = $ry1 + [int](($ry2 - $ry1) * 0.22)
    $sampleBot = $ry1 + [int](($ry2 - $ry1) * 0.78)
    for ($x = 0; $x -lt $W; $x++) {
      $count = 0
      for ($y = $sampleTop; $y -le $sampleBot; $y += 3) {
        $c = $bmp.GetPixel($x, $y)
        if ($c.R -lt 245 -or $c.G -lt 245 -or $c.B -lt 245) {
          $count++
          if ($count -ge 5) {
            $colHasCard[$x] = $true
            break
          }
        }
      }
    }

    $gridLeft = 0; $gridRight = $W - 1
    for ($x = 0; $x -lt $W; $x++) { if ($colHasCard[$x]) { $gridLeft = $x; break } }
    for ($x = $W - 1; $x -ge 0; $x--) { if ($colHasCard[$x]) { $gridRight = $x; break } }

    $colBands = Get-ContiguousBands -flags $colHasCard -minLen ([int](($gridRight - $gridLeft) * 0.08))
    if ($colBands.Count -ne 7) {
      $colBands = New-Object System.Collections.ArrayList
      $cellW = ($gridRight - $gridLeft + 1) / 7.0
      for ($ci = 0; $ci -lt 7; $ci++) {
        $xStart = $gridLeft + [int]($ci * $cellW)
        $xEnd   = $gridLeft + [int](($ci + 1) * $cellW) - 1
        [void]$colBands.Add(@($xStart, $xEnd))
      }
    }

    foreach ($cb in $colBands) {
      if ($cardIndex -ge $names.Count) { break }
      $name = $names[$cardIndex]
      $cardIndex++

      $cx1 = [int]$cb[0]
      $cx2 = [int]$cb[1]
      $cw  = $cx2 - $cx1 + 1
      $ch  = $ry2 - $ry1 + 1

      # Sample card pastel background from safe upper-left interior
      $offX = [int]($cw * 0.14)
      $offY = [int]($ch * 0.14)
      $bgX = $cx1 + [Math]::Max(8, $offX)
      $bgY = $ry1 + [Math]::Max(8, $offY)
      $bgC = $bmp.GetPixel($bgX, $bgY)
      $bgR = [int]$bgC.R
      $bgG = [int]$bgC.G
      $bgB = [int]$bgC.B

      # Find clear horizontal pastel band between 3D icon bottom and text label top
      $searchX1 = $cx1 + [int]($cw * 0.12)
      $searchX2 = $cx2 - [int]($cw * 0.12)
      $minGapY  = $ry1 + [int]($ch * 0.48)
      $maxGapY  = $ry1 + [int]($ch * 0.78)
      $splitY   = $ry1 + [int]($ch * 0.68)

      for ($y = $minGapY; $y -le $maxGapY; $y++) {
        $fgPixels = 0
        for ($x = $searchX1; $x -le $searchX2; $x++) {
          $px = $bmp.GetPixel($x, $y)
          $dr = [int]$px.R - $bgR
          $dg = [int]$px.G - $bgG
          $db = [int]$px.B - $bgB
          $dist = [Math]::Sqrt($dr*$dr + $dg*$dg + $db*$db)
          if ($dist -gt 24) {
            $fgPixels++
            if ($fgPixels -gt 1) { break }
          }
        }
        if ($fgPixels -eq 0) {
          $splitY = $y
          break
        }
      }

      $cropX = $cx1 + [int]($cw * 0.08)
      $cropY = $ry1 + [int]($ch * 0.06)
      $rawW  = ($cx2 - [int]($cw * 0.08)) - $cropX + 1
      $rawH  = $splitY - $cropY + 1
      $cropW = [Math]::Max(16, $rawW)
      $cropH = [Math]::Max(16, $rawH)

      $cropBmp = New-Object System.Drawing.Bitmap($cropW, $cropH, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
      $gCrop = [System.Drawing.Graphics]::FromImage($cropBmp)
      $destRect = New-Object System.Drawing.Rectangle(0, 0, $cropW, $cropH)
      $srcRect  = New-Object System.Drawing.Rectangle($cropX, $cropY, $cropW, $cropH)
      $gCrop.DrawImage($bmp, $destRect, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)
      $gCrop.Dispose()

      # Edge-connected BFS flood fill to make pastel card background transparent without erasing inner whites
      $visited = New-Object bool[] ($cropW * $cropH)
      $queue = New-Object 'System.Collections.Generic.Queue[int]'

      for ($x = 0; $x -lt $cropW; $x++) {
        $queue.Enqueue($x)
        $visited[$x] = $true
        $botIdx = ($cropH - 1) * $cropW + $x
        $queue.Enqueue($botIdx)
        $visited[$botIdx] = $true
      }
      for ($y = 1; $y -lt ($cropH - 1); $y++) {
        $leftIdx = $y * $cropW
        $queue.Enqueue($leftIdx)
        $visited[$leftIdx] = $true
        $rightIdx = $y * $cropW + ($cropW - 1)
        $queue.Enqueue($rightIdx)
        $visited[$rightIdx] = $true
      }

      while ($queue.Count -gt 0) {
        $idx = $queue.Dequeue()
        $py = [int]([Math]::Floor($idx / $cropW))
        $px = $idx - ($py * $cropW)

        $pixel = $cropBmp.GetPixel($px, $py)
        $dr = [int]$pixel.R - $bgR
        $dg = [int]$pixel.G - $bgG
        $db = [int]$pixel.B - $bgB
        $dist = [Math]::Sqrt($dr*$dr + $dg*$dg + $db*$db)
        $isNearWhite = ($pixel.R -ge 248 -and $pixel.G -ge 248 -and $pixel.B -ge 248)

        if ($dist -le 30 -or $isNearWhite) {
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
          $alphaCalc = [int]((($dist - 30) / 12.0) * 255)
          $alphaClamped = [Math]::Max(40, $alphaCalc)
          $alpha = [Math]::Min(255, $alphaClamped)
          $cropBmp.SetPixel($px, $py, [System.Drawing.Color]::FromArgb($alpha, $pixel.R, $pixel.G, $pixel.B))
        }
      }

      # Tight crop opaque pixels
      $minX = $cropW; $minY = $cropH; $maxX = -1; $maxY = -1
      for ($y = 0; $y -lt $cropH; $y++) {
        for ($x = 0; $x -lt $cropW; $x++) {
          if ($cropBmp.GetPixel($x, $y).A -gt 18) {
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

      $tightW = $maxX - $minX + 1
      $tightH = $maxY - $minY + 1

      # Normalize to crisp centered 128x128 transparent PNG
      $outSize = 128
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

      Write-Host "Extracted: $name.png ($($tightW)x$($tightH) -> 128x128)"
    }
  }
} finally {
  $bmp.Dispose()
}

Write-Host "Done! All 14 module icons extracted to $outDir"
