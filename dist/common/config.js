"use strict";
// src/common/config.ts
// Registro simples de autenticação por provider usando um arquivo JSON
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.isAuthenticated = isAuthenticated;
exports.markAuthenticated = markAuthenticated;
exports.clearAuthentication = clearAuthentication;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const electron_1 = require("electron");
const CONFIG_PATH = path_1.default.join(electron_1.app.getPath('userData'), 'auth-registry.json');
function ts() {
    return new Date().toISOString();
}
function load() {
    try {
        if (fs_1.default.existsSync(CONFIG_PATH)) {
            const registry = JSON.parse(fs_1.default.readFileSync(CONFIG_PATH, 'utf-8'));
            console.log(`[${ts()}] [Config] Registro carregado: ${Object.keys(registry).join(', ') || 'vazio'}`);
            return registry;
        }
        else {
            console.log(`[${ts()}] [Config] Nenhum registro encontrado (primeiro uso). Criando em: ${CONFIG_PATH}`);
        }
    }
    catch (e) {
        console.error(`[${ts()}] [Config] Erro ao ler auth-registry.json:`, e);
    }
    return {};
}
function save(registry) {
    try {
        const dir = path_1.default.dirname(CONFIG_PATH);
        if (!fs_1.default.existsSync(dir))
            fs_1.default.mkdirSync(dir, { recursive: true });
        fs_1.default.writeFileSync(CONFIG_PATH, JSON.stringify(registry, null, 2), 'utf-8');
        console.log(`[${ts()}] [Config] Registro salvo em: ${CONFIG_PATH}`);
    }
    catch (e) {
        console.error(`[${ts()}] [Config] Erro ao salvar auth-registry.json:`, e);
    }
}
// Verifica se o provider já foi autenticado anteriormente
function isAuthenticated(providerName) {
    const registry = load();
    const result = registry[providerName]?.authenticated === true;
    const lastLogin = registry[providerName]?.lastLogin ?? 'nunca';
    console.log(`[${ts()}] [Config] isAuthenticated(${providerName}): ${result} (último login: ${lastLogin})`);
    return result;
}
// Marca o provider como autenticado
function markAuthenticated(providerName) {
    const registry = load();
    registry[providerName] = {
        authenticated: true,
        lastLogin: new Date().toISOString(),
    };
    save(registry);
    console.log(`[${ts()}] [Config] ${providerName} marcado como autenticado em ${registry[providerName].lastLogin}`);
}
// Remove a autenticação de um provider (caso precise relogar)
function clearAuthentication(providerName) {
    const registry = load();
    const existia = !!registry[providerName];
    delete registry[providerName];
    save(registry);
    console.log(`[${ts()}] [Config] clearAuthentication(${providerName}): existia=${existia}`);
}
