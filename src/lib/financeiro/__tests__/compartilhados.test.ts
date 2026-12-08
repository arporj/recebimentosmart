import { describe, it, expect } from 'vitest';
import { semCompartilhadosNaoAceitos, isCompartilhadoNaoAceito } from '../compartilhados';

describe('semCompartilhadosNaoAceitos', () => {
  const proprio = { id: 'a', shared_by_user_id: null, shared_status: null };
  const semContaProprio = { id: 'b', shared_by_user_id: null, shared_status: null, account_id: null };
  const aceito = { id: 'c', shared_by_user_id: 'u2', shared_status: 'accepted' };
  const modificado = { id: 'd', shared_by_user_id: 'u2', shared_status: 'modified' };
  const pendente = { id: 'e', shared_by_user_id: 'u2', shared_status: 'pending' };

  it('remove só a cópia compartilhada que nunca foi aceita', () => {
    expect(semCompartilhadosNaoAceitos([proprio, semContaProprio, aceito, modificado, pendente]).map(t => t.id))
      .toEqual(['a', 'b', 'c', 'd']);
  });

  it('lançamento do próprio usuário com status pendente não é afetado', () => {
    expect(isCompartilhadoNaoAceito({ shared_by_user_id: null, shared_status: 'pending' })).toBe(false);
  });

  it('aceita null/undefined', () => {
    expect(semCompartilhadosNaoAceitos(null)).toEqual([]);
    expect(semCompartilhadosNaoAceitos(undefined)).toEqual([]);
  });
});
