# ============================================================================
# Script de Bloqueo de Internet para Proyecto Académico
# Escuela Politécnica Nacional - Ingeniería en Software
# ============================================================================
# Descripción: Bloquea el acceso a internet mediante reglas de firewall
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
    Write-Log "Iniciando bloqueo de internet..."
    
    # Verificar si la regla ya existe
    $existingRule = Get-NetFirewallRule -DisplayName $RuleName -ErrorAction SilentlyContinue
    
    if ($existingRule) {
        Write-Log "Regla de firewall ya existe. Habilitándola..."
        Enable-NetFirewallRule -DisplayName $RuleName
    } else {
        Write-Log "Creando nueva regla de firewall..."
        
        # Bloquear todo el tráfico saliente (outbound) excepto local
        New-NetFirewallRule -DisplayName $RuleName `
            -Direction Outbound `
            -Action Block `
            -RemoteAddress Internet `
            -Enabled True `
            -Profile Any `
            -Description "Bloqueo temporal de internet por detección de contenido violento - Proyecto EPN"
        
        Write-Log "Regla de firewall creada exitosamente"
    }
    
    # Verificar que la regla está activa
    $verifyRule = Get-NetFirewallRule -DisplayName $RuleName -ErrorAction SilentlyContinue
    if ($verifyRule -and $verifyRule.Enabled -eq $true) {
        Write-Log "ÉXITO: Internet bloqueado correctamente"
        Write-Log "========================================="
        exit 0
    } else {
        Write-Log "ERROR: No se pudo verificar la regla de firewall"
        exit 1
    }
    
} catch {
    Write-Log "ERROR: $($_.Exception.Message)"
    Write-Log "Stack Trace: $($_.ScriptStackTrace)"
    exit 1
}
