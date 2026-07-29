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

function ts(): string {
    return new Date().toISOString();
}

function load(): AuthRegistry {
    try {
        if (fs.existsSync(CONFIG_PATH)) {
            const registry = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf-8'));
            console.log(`[${ts()}] [Config] Registro carregado: ${Object.keys(registry).join(', ') || 'vazio'}`);
            return registry;
        } else {
            console.log(`[${ts()}] [Config] Nenhum registro encontrado (primeiro uso). Criando em: ${CONFIG_PATH}`);
        }
    } catch (e) {
        console.error(`[${ts()}] [Config] Erro ao ler auth-registry.json:`, e);
    }
    return {};
}

function save(registry: AuthRegistry): void {
    try {
        const dir = path.dirname(CONFIG_PATH);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(CONFIG_PATH, JSON.stringify(registry, null, 2), 'utf-8');
        console.log(`[${ts()}] [Config] Registro salvo em: ${CONFIG_PATH}`);
    } catch (e) {
        console.error(`[${ts()}] [Config] Erro ao salvar auth-registry.json:`, e);
    }
}

// Verifica se o provider já foi autenticado anteriormente
export function isAuthenticated(providerName: string): boolean {
    const registry = load();
    const result = registry[providerName]?.authenticated === true;
    const lastLogin = registry[providerName]?.lastLogin ?? 'nunca';
    console.log(`[${ts()}] [Config] isAuthenticated(${providerName}): ${result} (último login: ${lastLogin})`);
    return result;
}

// Marca o provider como autenticado
export function markAuthenticated(providerName: string): void {
    const registry = load();
    registry[providerName] = {
        authenticated: true,
        lastLogin: new Date().toISOString(),
    };
    save(registry);
    console.log(`[${ts()}] [Config] ${providerName} marcado como autenticado em ${registry[providerName].lastLogin}`);
}

// Remove a autenticação de um provider (caso precise relogar)
export function clearAuthentication(providerName: string): void {
    const registry = load();
    const existia = !!registry[providerName];
    delete registry[providerName];
    save(registry);
    console.log(`[${ts()}] [Config] clearAuthentication(${providerName}): existia=${existia}`);
}
