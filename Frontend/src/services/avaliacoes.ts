import api from './api';
import { cache } from './cache';
import type { Avaliacao } from '../types';

const TTL = 1000 * 60 * 5;

export const avaliacoesService = {
  listarPorObra: async (obraId: number): Promise<Avaliacao[]> => {
    const key = `avaliacoes:obra:${obraId}`;
    const cached = await cache.get<Avaliacao[]>(key);
    if (cached && !cached.isStale) return cached.value;
    try {
      const { data } = await api.get<Avaliacao[]>(`/avaliacoes/obra/${obraId}`);
      await cache.set(key, data, TTL);
      return data;
    } catch (err) {
      if (cached) return cached.value;
      throw err;
    }
  },

  listarPorUsuario: async (usuarioId: number): Promise<Avaliacao[]> => {
    const key = `avaliacoes:user:${usuarioId}`;
    const cached = await cache.get<Avaliacao[]>(key);
    if (cached && !cached.isStale) return cached.value;
    try {
      const { data } = await api.get<Avaliacao[]>(`/avaliacoes/usuario/${usuarioId}`);
      await cache.set(key, data, TTL);
      return data;
    } catch (err) {
      if (cached) return cached.value;
      throw err;
    }
  },

  criar: async (payload: {
    usuarioId: number;
    obraId: number;
    nota: number;
    comentario?: string;
  }): Promise<Avaliacao> => {
    const { data } = await api.post<Avaliacao>('/avaliacoes', payload);

    await cache.remove(`avaliacoes:obra:${payload.obraId}`);
    await cache.remove(`avaliacoes:user:${payload.usuarioId}`);
    await cache.remove(`obras:detail:${payload.obraId}`);
    await cache.clearByPrefix('obras:');

    return data;
  },

  atualizar: async (
    id: number,
    payload: { nota: number; comentario?: string }
  ): Promise<Avaliacao> => {
    const { data } = await api.put<Avaliacao>(`/avaliacoes/${id}`, payload);

    if (data.obra?.id) {
      await cache.remove(`avaliacoes:obra:${data.obra.id}`);
      await cache.remove(`obras:detail:${data.obra.id}`);
      await cache.clearByPrefix('obras:');
    }
    if (data.usuario?.id) await cache.remove(`avaliacoes:user:${data.usuario.id}`);

    return data;
  },

  deletar: async (id: number): Promise<void> => {
    await api.delete(`/avaliacoes/${id}`);
  },
};