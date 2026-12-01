import api from './api';
import { cache } from './cache';
import type { Obra, Page } from '../types';

const TTL_LIST = 1000 * 60 * 60;
const TTL_DETAIL = 1000 * 60 * 60 * 24;

export const obrasService = {
  listar: async (page = 0, size = 20): Promise<Page<Obra>> => {
    const key = `obras:list:${page}:${size}`;
    const cached = await cache.get<Page<Obra>>(key);
    if (cached && !cached.isStale) return cached.value;
    try {
      const { data } = await api.get<Page<Obra>>('/obras', { params: { page, size } });
      await cache.set(key, data, TTL_LIST);
      return data;
    } catch (err) {
      if (cached) return cached.value;
      throw err;
    }
  },

  buscarPorId: async (id: number): Promise<Obra> => {
    const key = `obras:detail:${id}`;
    const cached = await cache.get<Obra>(key);
    if (cached && !cached.isStale) return cached.value;
    try {
      const { data } = await api.get<Obra>(`/obras/${id}`);
      await cache.set(key, data, TTL_DETAIL);
      return data;
    } catch (err) {
      if (cached) return cached.value;
      throw err;
    }
  },

  buscarPorTitulo: async (termo: string, page = 0, size = 20): Promise<Page<Obra>> => {
    const key = `obras:search:${termo}:${page}:${size}`;
    const cached = await cache.get<Page<Obra>>(key);
    if (cached && !cached.isStale) return cached.value;
    try {
      const { data } = await api.get<Page<Obra>>('/obras/busca', { params: { termo, page, size } });
      await cache.set(key, data, TTL_LIST);
      return data;
    } catch (err) {
      if (cached) return cached.value;
      throw err;
    }
  },

  buscarPorTipo: async (tipo: 'FILME' | 'SERIE', page = 0, size = 20): Promise<Page<Obra>> => {
    const key = `obras:tipo:${tipo}:${page}:${size}`;
    const cached = await cache.get<Page<Obra>>(key);
    if (cached && !cached.isStale) return cached.value;
    try {
      const { data } = await api.get<Page<Obra>>(`/obras/tipo/${tipo}`, { params: { page, size } });
      await cache.set(key, data, TTL_LIST);
      return data;
    } catch (err) {
      if (cached) return cached.value;
      throw err;
    }
  },

  buscarPorGenero: async (generoId: number, page = 0, size = 20): Promise<Page<Obra>> => {
    const key = `obras:genero:${generoId}:${page}:${size}`;
    const cached = await cache.get<Page<Obra>>(key);
    if (cached && !cached.isStale) return cached.value;
    try {
      const { data } = await api.get<Page<Obra>>(`/obras/genero/${generoId}`, { params: { page, size } });
      await cache.set(key, data, TTL_LIST);
      return data;
    } catch (err) {
      if (cached) return cached.value;
      throw err;
    }
  },
};