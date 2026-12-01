import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { IonButton, IonContent, IonHeader, IonIcon, IonPage, IonSpinner, IonToast, useIonRouter } from '@ionic/react';
import { arrowBackOutline, star, heart, heartOutline } from 'ionicons/icons';
import { obrasService } from '../services/obras';
import { avaliacoesService } from '../services/avaliacoes';
import { historicosService } from '../services/historicos';
import { listasService } from '../services/listas';
import { notificationsService } from '../services/notifications';
import { useAuth } from '../contexts/AuthContext';
import type { Avaliacao, Obra, StatusHistorico } from '../types';
import './PagesCSS/ObraDetalhe.css';

const STATUS_OPTIONS: { value: StatusHistorico; label: string }[] = [
  { value: 'QUERO_VER', label: 'Quero ver' },
  { value: 'ASSISTINDO', label: 'Assistindo' },
  { value: 'ASSISTIDO', label: 'Assistido' },
  { value: 'ABANDONADO', label: 'Abandonado' },
];

export default function ObraDetalhe() {
  const { id } = useParams<{ id: string }>();
  const router = useIonRouter();
  const { user, isAuthenticated } = useAuth();

  const [obra, setObra] = useState<Obra | null>(null);
  const [reviews, setReviews] = useState<Avaliacao[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);

  const [statusAtual, setStatusAtual] = useState<StatusHistorico | null>(null);
  const [nota, setNota] = useState(8);
  const [comentario, setComentario] = useState('');
  const [enviandoReview, setEnviandoReview] = useState(false);

  const [isFavorito, setIsFavorito] = useState(false);
  const [listaFavoritosId, setListaFavoritosId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    const obraId = Number(id);

    Promise.all([
      obrasService.buscarPorId(obraId),
      avaliacoesService.listarPorObra(obraId),
    ])
      .then(([o, rs]) => {
        if (!active) return;
        setObra(o);
        setReviews(rs);
        
        if (user) {
          historicosService
            .listarPorUsuario(user.id)
            .then((hist) => {
              const meu = hist.find((h) => h.obra.id === obraId);
              if (meu) setStatusAtual(meu.status);
            })
            .catch(() => {});

          listasService.listarPorUsuario(user.id)
            .then((listas) => {
              const fav = listas.find((l) => l.tipo === 'FAVORITOS');
              if (fav) {
                setListaFavoritosId(fav.id);
                listasService.listarItens(fav.id).then((itens) => {
                  if (itens.some((i) => i.obra.id === obraId)) {
                    setIsFavorito(true);
                  }
                });
              }
            })
            .catch(() => {});
        }
      })
      .catch(() => setErro('Não foi possível carregar a obra.'))
      .finally(() => active && setLoading(false));

    return () => { active = false; };
  }, [id, user]);

  const handleStatus = async (status: StatusHistorico) => {
    if (!user) {
      setErro('Faça login para salvar na sua estante.');
      return;
    }
    try {
      await historicosService.registrar({
        usuarioId: user.id,
        obraId: Number(id),
        status,
      });
      setStatusAtual(status);

      if (obra?.dataLancamento) {
        if (status === 'QUERO_VER') {
          await notificationsService.scheduleReleaseNotification({
            obraId: obra.id,
            titulo: obra.titulo,
            dataLancamento: obra.dataLancamento,
          });
        } else {
          await notificationsService.cancelForObra(obra.id);
        }
      }
    } catch {
      setErro('Erro ao salvar status.');
    }
  };

  const toggleFavorito = async () => {
    if (!user) {
      setErro('Faça login para favoritar.');
      return;
    }
    
    if (!listaFavoritosId) {
      setErro('Sua lista de Favoritos ainda está sendo criada. Recarregue a página.');
      return;
    }

    try {
      if (isFavorito) {
        await listasService.removerItem(listaFavoritosId, obra!.id);
        setIsFavorito(false);
        setSucesso('Removido dos favoritos!');
      } else {
        await listasService.adicionarItem(listaFavoritosId, obra!.id);
        setIsFavorito(true);
        setSucesso('Adicionado aos favoritos!');
      }
    } catch (err: any) {
      setErro(err?.response?.data?.message || 'Erro ao atualizar favoritos.');
    }
  };

  const submitReview = async () => {
    if (!user || !obra) return;
    setEnviandoReview(true);
    try {
      await avaliacoesService.criar({
        usuarioId: user.id,
        obraId: obra.id,
        nota,
        comentario,
      });
      
      setComentario('');
      
      const rs = await avaliacoesService.listarPorObra(obra.id);
      setReviews(rs);
      const atualizada = await obrasService.buscarPorId(obra.id);
      setObra(atualizada);
      setSucesso('Avaliação enviada!');
    } catch {
      setErro('Não foi possível salvar sua avaliação.');
    } finally {
      setEnviandoReview(false);
    }
  };

  if (loading) {
    return (
      <IonPage>
        <IonContent className="detalhe-content">
          <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 80 }}>
            <IonSpinner name="crescent" />
          </div>
        </IonContent>
      </IonPage>
    );
  }

  if (!obra) {
    return (
      <IonPage>
        <IonContent className="detalhe-content">
          <div style={{ padding: 24, textAlign: 'center', color: '#b0b0c0' }}>
            Obra não encontrada.
            <IonButton expand="block" onClick={() => router.goBack()}>
              Voltar
            </IonButton>
          </div>
        </IonContent>
      </IonPage>
    );
  }

  const ano = obra.dataLancamento ? new Date(obra.dataLancamento).getFullYear() : null;
  const notaMedia = Number(obra.notaMedia ?? 0);

  return (
    <IonPage>
      <IonHeader className="ion-no-border">
        <div style={{ padding: '16px', background: 'transparent' }}>
          <IonIcon
            icon={arrowBackOutline}
            style={{ fontSize: 24, color: '#fff', cursor: 'pointer' }}
            onClick={() => router.goBack()}
          />
        </div>
      </IonHeader>

      <IonContent className="detalhe-content">
        <div className="detalhe-backdrop">
          {obra.backdropUrl && <img src={obra.backdropUrl} alt={obra.titulo} />}
        </div>

        <div className="detalhe-top">
          <div className="detalhe-poster">
            {obra.posterUrl ? (
              <img src={obra.posterUrl} alt={obra.titulo} />
            ) : (
              <div className="detalhe-poster-empty">🎬</div>
            )}
          </div>
          <div className="detalhe-info" style={{ paddingTop: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <h1>{obra.titulo}</h1>
              {isAuthenticated && (
                <IonIcon
                  icon={isFavorito ? heart : heartOutline}
                  style={{ 
                    fontSize: 28, 
                    color: isFavorito ? '#ff3b30' : '#b0b0c0', 
                    cursor: 'pointer',
                    marginTop: 4
                  }}
                  onClick={toggleFavorito}
                />
              )}
            </div>
            {obra.tituloOriginal && (
              <p className="detalhe-original">{obra.tituloOriginal}</p>
            )}
            <div className="detalhe-meta">
              <span>{ano ?? '—'}</span>
              <span>{obra.tipo === 'FILME' ? 'Filme' : 'Série'}</span>
              <span className="detalhe-rating">
                <IonIcon icon={star} /> {notaMedia.toFixed(1)}
              </span>
            </div>
          </div>
        </div>

        {obra.sinopse && (
          <div className="detalhe-section">
            <h3>Sinopse</h3>
            <p className="detalhe-sinopse">{obra.sinopse}</p>
          </div>
        )}

        {obra.generos && obra.generos.length > 0 && (
          <div className="detalhe-section">
            <h3>Gêneros</h3>
            <div className="detalhe-chips">
              {obra.generos.map((g) => (
                <span key={g.id} className="detalhe-chip">{g.nome}</span>
              ))}
            </div>
          </div>
        )}

        <div className="detalhe-actions">
          {isAuthenticated ? (
            <div className="detalhe-status-row">
              {STATUS_OPTIONS.map((opt) => (
                <div
                  key={opt.value}
                  className={`detalhe-status-btn ${statusAtual === opt.value ? 'active' : ''}`}
                  onClick={() => handleStatus(opt.value)}
                >
                  {opt.label}
                </div>
              ))}
            </div>
          ) : (
            <div
              className="detalhe-login-prompt"
              onClick={() => router.push('/login', 'forward')}
            >
              Entre para salvar na sua estante →
            </div>
          )}
        </div>

        {isAuthenticated && (
          <div className="detalhe-review-form">
            <h3>Deixar um comentário</h3>
            <div className="detalhe-nota-input">
              <input
                type="range"
                min="0"
                max="10"
                step="0.5"
                value={nota}
                onChange={(e) => setNota(Number(e.target.value))}
              />
              <span className="detalhe-nota-valor">{nota.toFixed(1)}</span>
            </div>
            <textarea
              className="detalhe-textarea"
              placeholder="Escreva um comentário (opcional)..."
              value={comentario}
              onChange={(e) => setComentario(e.target.value)}
            />
            <IonButton
              expand="block"
              className="landing-btn-email"
              style={{ marginTop: 12, marginBottom: 0 }}
              onClick={submitReview}
              disabled={enviandoReview}
            >
              {enviandoReview ? <IonSpinner name="dots" /> : 'Enviar avaliação'}
            </IonButton>
          </div>
        )}

        <div className="detalhe-section">
          <h3>Comentários ({reviews.filter((r) => r.comentario).length})</h3>
          {reviews.filter((r) => r.comentario).length === 0 ? (
            <p className="detalhe-sinopse">Ainda não há comentários.</p>
          ) : (
            <div className="detalhe-reviews-list">
              {reviews
                .filter((r) => r.comentario)
                .map((r) => {
                  const inicial = r.usuario.nome?.charAt(0).toUpperCase() ?? '?';
                  const data = new Date(r.dataAvaliacao).toLocaleDateString('pt-BR');
                  return (
                    <div key={r.id} className="detalhe-review">
                      <div className="detalhe-review-header">
                        <div className="detalhe-review-user">
                          <div className="detalhe-review-avatar">
                            {r.usuario.avatarUrl ? (
                              <img src={r.usuario.avatarUrl} alt={r.usuario.nome} />
                            ) : (
                              inicial
                            )}
                          </div>
                          <div>
                            <div className="detalhe-review-name">{r.usuario.nome}</div>
                            <div className="detalhe-review-date">{data}</div>
                          </div>
                        </div>
                        <div className="detalhe-review-nota">
                          <IonIcon icon={star} /> {Number(r.nota).toFixed(1)}
                        </div>
                      </div>
                      <p className="detalhe-review-comment">{r.comentario}</p>
                    </div>
                  );
                })}
            </div>
          )}
        </div>

        <div style={{ height: 32 }} />

        <IonToast
          isOpen={!!erro}
          message={erro ?? ''}
          duration={3000}
          color="danger"
          onDidDismiss={() => setErro(null)}
        />
        <IonToast
          isOpen={!!sucesso}
          message={sucesso ?? ''}
          duration={2000}
          color="success"
          onDidDismiss={() => setSucesso(null)}
        />
      </IonContent>
    </IonPage>
  );
}