// src/state/machine.ts
// Máquina de estados simples e determinística para controlar o ciclo de vida de uma sessão de IA

import { SessionState } from '../common/types';

// Define quais transições são válidas para cada estado
const VALID_TRANSITIONS: Record<SessionState, SessionState[]> = {
    idle:     ['starting'],
    starting: ['loading', 'idle'],
    loading:  ['ready', 'idle'],
    ready:    ['busy', 'closing'],
    busy:     ['ready', 'closing'],
    closing:  ['idle'],
};

export class StateMachine {
    private state: SessionState = 'idle';

    getState(): SessionState {
        return this.state;
    }

    // Tenta transitar para o novo estado. Lança erro se a transição for inválida.
    transition(next: SessionState): void {
        const allowed = VALID_TRANSITIONS[this.state];
        if (!allowed.includes(next)) {
            throw new Error(`Transição inválida: ${this.state} -> ${next}`);
        }
        console.log(`[StateMachine] ${this.state} -> ${next}`);
        this.state = next;
    }

    // Retorna true se a transição for permitida sem lançar exceção
    canTransition(next: SessionState): boolean {
        return VALID_TRANSITIONS[this.state].includes(next);
    }

    reset(): void {
        this.state = 'idle';
    }
}
