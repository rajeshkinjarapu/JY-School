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
        [void]$bands.Add(@($start, $i - 1))
      }
      $start = -1
    }
  }
  if ($start -ne -1 -and ($flags.Length - $start) -ge $minLen) {
    [void]$bands.Add(@($start, $flags.Length - 1))
  }
  return ,$bands
}

$bmp = [System.Drawing.Bitmap]::new($srcPath)
try {
  $W = $bmp.Width
  $H = $bmp.Height

  # Detect 2 card rows by scanning non-near-white horizontal pixels
  $rowHasCard = New-Object bool[] $H
  for ($y = 0; $y -lt $H; $y++) {
    $count = 0
    for ($x = 0; $x -lt $W; $x += 4) {
      $c = $bmp.GetPixel($x, $y)
      if ($c.R -lt 247 -or $c.G -lt 247 -or $c.B -lt 247) {
        $count++
        if ($count -ge 6) {
          $rowHasCard[$y] = $true
          break
        }
      }
    }
  }
  $rowBands = Get-ContiguousBands -flags $rowHasCard -minLen ([int]($H * 0.18))
  if ($rowBands.Count -ne 2) {
    $rowBands = New-Object System.Collections.ArrayList
    [void]$rowBands.Add(@(0, [int]($H / 2) - 1))
    [void]$rowBands.Add(@([int]($H / 2), $H - 1))
  }

  $cardIndex = 0
  foreach ($rb in $rowBands) {
    $ry1 = [int]$rb[0]
    $ry2 = [int]$rb[1]

    # Detect 7 card columns in this row
    $colHasCard = New-Object bool[] $W
    $sampleTop = $ry1 + [int](($ry2 - $ry1) * 0.20)
    $sampleBot = $ry1 + [int](($ry2 - $ry1) * 0.80)
    for ($x = 0; $x -lt $W; $x++) {
      $count = 0
      for ($y = $sampleTop; $y -le $sampleBot; $y += 4) {
        $c = $bmp.GetPixel($x, $y)
        if ($c.R -lt 247 -or $c.G -lt 247 -or $c.B -lt 247) {
          $count++
          if ($count -ge 4) {
            $colHasCard[$x] = $true
            break
          }
        }
      }
    }
    $colBands = Get-ContiguousBands -flags $colHasCard -minLen ([int]($W * 0.06))
    if ($colBands.Count -ne 7) {
      $colBands = New-Object System.Collections.ArrayList
      $cellW = $W / 7.0
      for ($ci = 0; $ci -lt 7; $ci++) {
        [void]$colBands.Add(@([int]($ci * $cellW), [int](($ci + 1) * $cellW) - 1))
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

      # Sample card pastel background from safe inner corner
      $bgX = $cx1 + [int]([Math]::Min(14, $cw * 0.10))
      $bgY = $ry1 + [int]([Math]::Min(14, $ch * 0.10))
      $bgC = $bmp.GetPixel($bgX, $bgY)
      $bgR = [int]$bgC.R
      $bgG = [int]$bgC.G
      $bgB = [int]$bgC.B

      # Find split row between 3D icon and text label (below 46% height)
      $searchX1 = $cx1 + [int]($cw * 0.10)
      $searchX2 = $cx2 - [int]($cw * 0.10)
      $minGapY  = $ry1 + [int]($ch * 0.45)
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
      $cropW = [Math]::Max(16, ($cx2 - [int]($cw * 0.08)) - $cropX + 1)
      $cropH = [Math]::Max(16, $splitY - $cropY + 1)

      $cropBmp = [System.Drawing.Bitmap]::new($cropW, $cropH, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
      $gCrop = [System.Drawing.Graphics]::FromImage($cropBmp)
      $gCrop.DrawImage($bmp, [System.Drawing.Rectangle]::new(0, 0, $cropW, $cropH), [System.Drawing.Rectangle]::new($cropX, $cropY, $cropW, $cropH), [System.Drawing.GraphicsUnit]::Pixel)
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
          $alpha = [int]([Math]::Min(255, [Math]::Max(40, (($dist - 30) / 12.0) * 255)))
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
      $scale = [Math]::Min($targetBox / [double]$tightW, $targetBox / [double]$tightH)
      $drawW = [int][Math]::Round($tightW * $scale)
      $drawH = [int][Math]::Round($tightH * $scale)
      $drawX = [int](($outSize - $drawW) / 2)
      $drawY = [int](($outSize - $drawH) / 2)

      $outBmp = [System.Drawing.Bitmap]::new($outSize, $outSize, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
      $gOut = [System.Drawing.Graphics]::FromImage($outBmp)
      $gOut.Clear([System.Drawing.Color]::Transparent)
      $gOut.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $gOut.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
      $gOut.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
      $gOut.DrawImage(
        $cropBmp,
        [System.Drawing.Rectangle]::new($drawX, $drawY, $drawW, $drawH),
        [System.Drawing.Rectangle]::new($minX, $minY, $tightW, $tightH),
        [System.Drawing.GraphicsUnit]::Pixel
      )
      $gOut.Dispose()

      $outFile = Join-Path $outDir "$name.png"
      $outBmp.Save($outFile, [System.Drawing.Imaging.ImageFormat]::Png)
      $outBmp.Dispose()
      $cropBmp.Dispose()

      Write-Host "Extracted: $outFile ($($tightW)x$($tightH) -> 128x128)"
    }
  }
} finally {
  $bmp.Dispose()
}

Write-Host "Done! All 14 module icons extracted to $outDir"
