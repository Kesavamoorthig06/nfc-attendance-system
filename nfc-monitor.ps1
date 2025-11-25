#!/usr/bin/env pwsh

# NFC Tag Monitor via ADB
# Monitors logcat for NFC tag detections and posts them to the backend

$BACKEND_URL = "http://localhost:4000"
$DEVICE = "d3e0ace5"  # Your device ID

Write-Host "🔍 Monitoring NFC tags on device $DEVICE..." -ForegroundColor Green
Write-Host "📡 Backend: $BACKEND_URL" -ForegroundColor Cyan
Write-Host "Tap NFC tags to your phone..." -ForegroundColor Yellow
Write-Host ""

# Clear logcat buffer
C:\adb\platform-tools\adb.exe -s $DEVICE logcat -c

# Monitor logcat for NFC events
C:\adb\platform-tools\adb.exe -s $DEVICE logcat -v time | ForEach-Object {
    $line = $_
    
    # Look for NFC tag discovery patterns
    if ($line -match "NfcService" -or 
        $line -match "Tag" -or 
        $line -match "NfcTag" -or
        $line -match "tech\.nfc" -or
        $line -match "TagTechnology") {
        
        Write-Host "NFC Event: $line" -ForegroundColor Green
        
        # Try to extract tag ID from various patterns
        $tagId = $null
        
        if ($line -match "UID:\s*(\S+)") {
            $tagId = $Matches[1]
        }
        elseif ($line -match "Tag\s+ID:\s*(\S+)") {
            $tagId = $Matches[1]
        }
        elseif ($line -match "UUID=(\S+)") {
            $tagId = $Matches[1]
        }
        
        if ($tagId) {
            Write-Host "Tag ID: $tagId" -ForegroundColor Cyan
            
            # Send to backend
            try {
                $timestamp = Get-Date -Format "o"
                $payload = @{ source = "adb-logcat"; timestamp = $timestamp }
                $body = @{
                    tagId = $tagId
                    tech = "ADB-Monitor"
                    deviceName = "OPPO CPH2569"
                    rawPayload = $payload
                } | ConvertTo-Json
                
                $response = Invoke-RestMethod -Uri "$BACKEND_URL/api/logs" -Method POST -Body $body -ContentType "application/json"
                Write-Host "Logged to backend" -ForegroundColor Green
            }
            catch {
                $errorMsg = $_.Exception.Message
                Write-Host "Failed to log: $errorMsg" -ForegroundColor Red
            }
            
            Write-Host ""
        }
    }
}
