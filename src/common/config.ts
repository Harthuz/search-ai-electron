// src/common/config.ts
// Registro simples de autenticação por provider usando um arquivo JSON

import fs from 'fs';
import path from 'path';
import { app } from 'electron';

const CONFIG_PATH = path.join(app.getPath('userData'), 'auth-registry.json');

interface AuthRegistry {
    [providerName: string]: {
        authenticated: boolean;
        lastLogin: string; // ISO date
    };
}

function load(): AuthRegistry {
    try {
        if (fs.existsSync(CONFIG_PATH)) {
            return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf-8'));
        }
    } catch (e) {
        console.error('[Config] Erro ao ler auth-registry.json:', e);
    }
    return {};
}

function save(registry: AuthRegistry): void {
    try {
        const dir = path.dirname(CONFIG_PATH);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(CONFIG_PATH, JSON.stringify(registry, null, 2), 'utf-8');
    } catch (e) {
        console.error('[Config] Erro ao salvar auth-registry.json:', e);
    }
}

// Verifica se o provider já foi autenticado anteriormente
export function isAuthenticated(providerName: string): boolean {
    const registry = load();
    return registry[providerName]?.authenticated === true;
}

// Marca o provider como autenticado
export function markAuthenticated(providerName: string): void {
    const registry = load();
    registry[providerName] = {
        authenticated: true,
        lastLogin: new Date().toISOString(),
    };
    save(registry);
    console.log(`[Config] ${providerName} marcado como autenticado.`);
}

// Remove a autenticação de um provider (caso precise relogar)
export function clearAuthentication(providerName: string): void {
    const registry = load();
    delete registry[providerName];
    save(registry);
    console.log(`[Config] Autenticação de ${providerName} removida.`);
}
