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

function ts(): string {
    return new Date().toISOString();
}

export class StateMachine {
    private state: SessionState = 'idle';
    private label: string;

    // label identifica qual provider está usando esta instância (para rastrear nos logs)
    constructor(label = 'StateMachine') {
        this.label = label;
    }

    getState(): SessionState {
        return this.state;
    }

    // Tenta transitar para o novo estado. Lança erro se a transição for inválida.
    transition(next: SessionState, reqId?: number): void {
        const allowed = VALID_TRANSITIONS[this.state];
        const rid = reqId ?? '–';

        if (!allowed.includes(next)) {
            const msg = `[${ts()}] [req:${rid}] [${this.label}] TRANSIÇÃO INVÁLIDA: ${this.state} -> ${next} (permitidas: ${allowed.join(', ')})`;
            console.error(msg);
            throw new Error(`Transição inválida: ${this.state} -> ${next}`);
        }

        console.log(`[${ts()}] [req:${rid}] [${this.label}] ${this.state} -> ${next}`);
        this.state = next;
    }

    // Verifica se a transição é permitida (sem efeito colateral)
    canTransition(next: SessionState, reqId?: number): boolean {
        const result = VALID_TRANSITIONS[this.state].includes(next);
        const rid = reqId ?? '–';
        console.log(`[${ts()}] [req:${rid}] [${this.label}] canTransition(${next}): ${result} (estado atual: ${this.state})`);
        return result;
    }

    reset(reqId?: number): void {
        const rid = reqId ?? '–';
        console.log(`[${ts()}] [req:${rid}] [${this.label}] reset: ${this.state} -> idle`);
        this.state = 'idle';
    }
}
