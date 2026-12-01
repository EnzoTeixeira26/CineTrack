import api from './api';
import { cache } from './cache';
import type { Genero } from '../types';

const TTL_GENEROS = 1000 * 60 * 60 * 24 * 7; // 7 dias (raramente mudam)

export const generosService = {
  listar: async (): Promise<Genero[]> => {
    const key = 'generos:all';
    const cached = await cache.get<Genero[]>(key);
    if (cached && !cached.isStale) return cached.value;

    try {
      const { data } = await api.get<Genero[]>('/generos');
      await cache.set(key, data, TTL_GENEROS);
      return data;
    } catch (err) {
      if (cached) return cached.value;
      throw err;
    }
  },
};