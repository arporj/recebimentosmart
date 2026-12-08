// compartilhados — resíduos do recurso de lançamentos compartilhados (descontinuado: menu
// removido em 5da1867, clonagem automática pausada em 62462a1).
//
// Quando alguém compartilhava um lançamento, o sistema criava uma cópia na conta do
// destinatário com shared_by_user_id preenchido, sem conta bancária e shared_status 'pending'
// (aguardando aceite). Como a tela de aceite saiu do menu, essas cópias nunca serão aceitas nem
// recusadas — mas continuavam entrando no extrato ("Sem Conta"), no saldo acumulado, no
// Dashboard e no Artie como despesas/receitas atrasadas, distorcendo os saldos do destinatário.
//
// Cópias já aceitas (shared_status 'accepted') foram assumidas pelo usuário numa conta dele e
// continuam valendo normalmente.

interface SharedFields {
  shared_by_user_id?: string | null;
  shared_status?: string | null;
}

/** true para a cópia recebida via compartilhamento que nunca foi aceita. */
export function isCompartilhadoNaoAceito(t: SharedFields): boolean {
  return !!t.shared_by_user_id && t.shared_status === 'pending';
}

/** Remove da lista as cópias compartilhadas nunca aceitas (não fazem parte das finanças do usuário). */
export function semCompartilhadosNaoAceitos<T>(rows: T[] | null | undefined): T[] {
  return (rows || []).filter(t => !isCompartilhadoNaoAceito(t as SharedFields));
}
