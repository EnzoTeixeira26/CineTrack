import api from './api';
import { cache } from './cache';
import type { Lista, ListaItem } from '../types';

const TTL = 1000 * 60 * 30;

export const listasService = {
  listarPorUsuario: async (usuarioId: number): Promise<Lista[]> => {
    const key = `listas:user:${usuarioId}`;
    const cached = await cache.get<Lista[]>(key);
    if (cached && !cached.isStale) return cached.value;
    try {
      const { data } = await api.get<Lista[]>(`/listas/usuario/${usuarioId}`);
      await cache.set(key, data, TTL);
      return data;
    } catch (err) {
      if (cached) return cached.value;
      throw err;
    }
  },

  buscarPorId: async (id: number): Promise<Lista> => {
    const key = `listas:detail:${id}`;
    const cached = await cache.get<Lista>(key);
    if (cached && !cached.isStale) return cached.value;
    try {
      const { data } = await api.get<Lista>(`/listas/${id}`);
      await cache.set(key, data, TTL);
      return data;
    } catch (err) {
      if (cached) return cached.value;
      throw err;
    }
  },

  criar: async (payload: {
    usuarioId: number;
    nome: string;
    tipo: 'FAVORITOS' | 'WATCHLIST' | 'CUSTOM';
    descricao?: string;
    publica: boolean;
  }): Promise<Lista> => {
    const { data } = await api.post<Lista>('/listas', payload);
    // Limpa o cache do usuário para forçar a atualização
    await cache.remove(`listas:user:${payload.usuarioId}`);
    return data;
  },

  atualizar: async (
    id: number,
    payload: { nome: string; descricao?: string; publica: boolean }
  ): Promise<Lista> => {
    const { data } = await api.put<Lista>(`/listas/${id}`, payload);
    await cache.remove(`listas:detail:${id}`);
    if (data.usuario?.id) await cache.remove(`listas:user:${data.usuario.id}`);
    return data;
  },

  deletar: async (id: number, usuarioId?: number): Promise<void> => {
    await api.delete(`/listas/${id}`);
    await cache.remove(`listas:detail:${id}`);
    await cache.remove(`listas:itens:${id}`);
    if (usuarioId) await cache.remove(`listas:user:${usuarioId}`);
  },

  listarItens: async (id: number): Promise<ListaItem[]> => {
    const key = `listas:itens:${id}`;
    const cached = await cache.get<ListaItem[]>(key);
    if (cached && !cached.isStale) return cached.value;
    try {
      const { data } = await api.get<ListaItem[]>(`/listas/${id}/itens`);
      await cache.set(key, data, TTL);
      return data;
    } catch (err) {
      if (cached) return cached.value;
      throw err;
    }
  },

  adicionarItem: async (listaId: number, obraId: number, ordem?: number): Promise<ListaItem> => {
    const { data } = await api.post<ListaItem>(`/listas/${listaId}/itens`, { obraId, ordem });
    await cache.remove(`listas:itens:${listaId}`);
    await cache.clearByPrefix('listas:user:');
    return data;
  },

  removerItem: async (listaId: number, obraId: number): Promise<void> => {
    await api.delete(`/listas/${listaId}/itens/${obraId}`);
    await cache.remove(`listas:itens:${listaId}`);
    await cache.clearByPrefix('listas:user:');
  },
};