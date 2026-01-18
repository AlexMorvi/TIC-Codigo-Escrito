# ============================================================================
# Script de Desbloqueo de Internet para Proyecto Académico
# Escuela Politécnica Nacional - Ingeniería en Software
# ============================================================================
# Descripción: Restaura el acceso a internet removiendo reglas de firewall
# Uso: Ejecutar como administrador
# ============================================================================

# Configuración
$ErrorActionPreference = "Stop"
$LogFile = Join-Path $PSScriptRoot "firewall_actions.log"
$RuleName = "EPN_ContentFilter_BlockAll"

function Write-Log {
    param([string]$Message)
    $Timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    $LogMessage = "[$Timestamp] $Message"
    Add-Content -Path $LogFile -Value $LogMessage
    Write-Host $LogMessage
}

# Verificar permisos de administrador
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    Write-Log "ERROR: Este script requiere permisos de administrador"
    exit 1
}

try {
    Write-Log "========================================="
    Write-Log "Iniciando desbloqueo de internet..."
    
    # Verificar si la regla existe
    $existingRule = Get-NetFirewallRule -DisplayName $RuleName -ErrorAction SilentlyContinue
    
    if ($existingRule) {
        Write-Log "Removiendo regla de firewall..."
        Remove-NetFirewallRule -DisplayName $RuleName
        Write-Log "Regla de firewall removida exitosamente"
    } else {
        Write-Log "AVISO: No se encontró ninguna regla de bloqueo activa"
    }
    
    # Verificar que la regla fue removida
    $verifyRule = Get-NetFirewallRule -DisplayName $RuleName -ErrorAction SilentlyContinue
    if (-not $verifyRule) {
        Write-Log "ÉXITO: Internet desbloqueado correctamente"
        Write-Log "========================================="
        exit 0
    } else {
        Write-Log "ERROR: La regla todavía existe después de intentar removerla"
        exit 1
    }
    
} catch {
    Write-Log "ERROR: $($_.Exception.Message)"
    Write-Log "Stack Trace: $($_.ScriptStackTrace)"
    exit 1
}
