"use strict";
// src/state/machine.ts
// Máquina de estados simples e determinística para controlar o ciclo de vida de uma sessão de IA
Object.defineProperty(exports, "__esModule", { value: true });
exports.StateMachine = void 0;
// Define quais transições são válidas para cada estado
const VALID_TRANSITIONS = {
    idle: ['starting'],
    starting: ['loading', 'idle'],
    loading: ['ready', 'idle'],
    ready: ['busy', 'closing'],
    busy: ['ready', 'closing'],
    closing: ['idle'],
};
class StateMachine {
    state = 'idle';
    getState() {
        return this.state;
    }
    // Tenta transitar para o novo estado. Lança erro se a transição for inválida.
    transition(next) {
        const allowed = VALID_TRANSITIONS[this.state];
        if (!allowed.includes(next)) {
            throw new Error(`Transição inválida: ${this.state} -> ${next}`);
        }
        console.log(`[StateMachine] ${this.state} -> ${next}`);
        this.state = next;
    }
    // Retorna true se a transição for permitida sem lançar exceção
    canTransition(next) {
        return VALID_TRANSITIONS[this.state].includes(next);
    }
    reset() {
        this.state = 'idle';
    }
}
exports.StateMachine = StateMachine;
