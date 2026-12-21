import React, { useEffect, useRef, useState } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { nanoid } from 'nanoid';
import { Check, Footprints, Upload, User } from 'lucide-react';
import { db } from '../../firebase';
import { uploadFile } from '../../utils/storage';
import { readTokenVisionShape } from '../tactical-shared/tokenVisionShape';
import { resolveCampaignPersonality } from './personalities';
import { chooseCampaignMapAppearance, getCampaignFigure, getCampaignPortrait, getPieceAppearance } from './tokenAppearance';

const focusStyle = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c8aa6e]';
const actionStyle = `inline-flex min-h-[44px] items-center justify-center gap-2 px-3 text-[10px] font-bold uppercase tracking-widest text-[#c8aa6e] hover:text-[#f8e7b9] disabled:opacity-50 ${focusStyle}`;
const sectionTitle = 'text-[10px] font-bold uppercase tracking-widest text-[#c8aa6e]';

// Both hosts key this editor by the character and personality. The inspector
// also includes the scene and piece so an upload cannot land on a new selection.
export function CampaignTokenArtwork({ character, artKey, token, updateItem, onClose }) {
  const input = useRef(null);
  const mounted = useRef(false);
  const pending = useRef(false);
  const [images, setImages] = useState({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const latest = useRef();
  latest.current = { character, token, images, updateItem };

  useEffect(() => {
    mounted.current = true;
    const ref = doc(db, 'characters', character.id, 'canvas', 'appearance');
    const unsubscribe = onSnapshot(ref, snapshot => {
      setImages(snapshot.data() || {});
      setLoading(false);
    }, () => {
      setLoading(false);
      setError('No se pudo cargar el token guardado en la ficha.');
    });
    return () => { mounted.current = false; unsubscribe(); };
  }, [character.id]);

  const piece = getPieceAppearance(token, character.id);
  const name = resolveCampaignPersonality(artKey)?.name || character.name;
  const figure = getCampaignFigure({ ...piece?.images, ...images }, artKey, name);
  const portrait = getCampaignPortrait(character, artKey) || token?.portrait || (!piece && token?.img) || '';
  const selected = piece?.mode === 'token' && token?.img && !token.isCircular ? 'token' : 'portrait';

  const apply = async (mode, addedImage) => {
    const current = latest.current;
    const library = addedImage ? { ...current.images, [artKey]: addedImage } : current.images;
    const changes = chooseCampaignMapAppearance(current.token, current.character, artKey, mode, library);
    if (!changes) return;
    if (current.token.blocksVision && !changes.isCircular && changes.img !== current.token.img) {
      changes.visionBlockerShape = await readTokenVisionShape(changes.img);
    }
    if (mounted.current) latest.current.updateItem(current.token.id, changes, true, 'Aspecto aplicado en este escenario.');
  };

  const select = async mode => {
    if (pending.current) return;
    if (mode === 'token' && !figure) { input.current?.click(); return; }
    if (selected === mode && (mode === 'portrait' ? token.isCircular : figure === token.img)) return;
    pending.current = true;
    setBusy(true);
    try {
      await apply(mode);
    } finally {
      pending.current = false;
      if (mounted.current) setBusy(false);
    }
  };

  const upload = async event => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || pending.current) return;
    setNotice('');
    if (!(file.type ? /^image\/(png|jpeg|webp)$/i.test(file.type) : /\.(png|jpe?g|webp)$/i.test(file.name))) {
      setError('Elige una imagen PNG, WebP o JPG.');
      return;
    }
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      const extension = file.type.split('/')[1] || file.name.split('.').pop();
      const url = await uploadFile(file, `CanvasTokens/${character.id}/${artKey}/${nanoid()}.${extension}`);
      await setDoc(doc(db, 'characters', character.id, 'canvas', 'appearance'), { [artKey]: url }, { merge: true });
      if (!mounted.current) return;
      setImages(previous => ({ ...previous, [artKey]: url }));
      if (token) await apply('token', url);
      else setNotice(`Token de ${name} guardado.`);
    } catch {
      if (mounted.current) setError('No se pudo guardar el token. Vuelve a subir la imagen.');
    } finally {
      pending.current = false;
      if (mounted.current) setBusy(false);
    }
  };

  return (
    <section aria-label={token ? 'Aspecto en este escenario' : `Token de ${name}`} className="space-y-3">
      <h4 className={sectionTitle}>{token ? 'Aspecto en este escenario' : `Token de ${name}`}</h4>
      {token ? (
        <div className="grid grid-cols-2 gap-2">
          {[['portrait', 'Retrato', portrait], ['token', 'Token', figure]].map(([mode, label, src]) => (
            <button type="button" key={mode} aria-pressed={selected === mode} disabled={busy || (loading && mode === 'token')}
              onClick={() => select(mode)}
              className={`relative flex min-h-[84px] flex-col items-center justify-center gap-1.5 rounded border p-2 text-[10px] font-bold uppercase tracking-widest transition-colors disabled:opacity-60 ${focusStyle} ${selected === mode ? 'border-[#c8aa6e] bg-[#c8aa6e]/10 text-[#f8e7b9]' : 'border-slate-700 bg-[#0b1120] text-slate-400 hover:border-[#c8aa6e]/60 hover:text-slate-200'}`}>
              {selected === mode && <Check size={13} aria-hidden="true" className="absolute right-2 top-2 text-[#c8aa6e]" />}
              {src ? <img src={src} alt="" className={mode === 'portrait' ? 'h-11 w-11 rounded-full border border-[#c8aa6e]/70 object-cover' : 'h-11 w-full object-contain'} />
                : mode === 'portrait' ? <User size={34} aria-hidden="true" /> : <Upload size={25} aria-hidden="true" />}
              {mode === 'token' && !src && !loading ? 'Subir token' : label}
            </button>
          ))}
        </div>
      ) : (
        <div className="flex min-h-[170px] flex-col items-center justify-center gap-3 border-y border-[#c8aa6e]/25 bg-[#0b1120] p-4">
          {figure ? <img src={figure} alt={`Figura de ${name}`} className="aspect-square w-full max-w-[300px] object-contain" /> :
            <><Footprints size={32} aria-hidden="true" className="text-[#c8aa6e]/60" /><span className="text-sm text-slate-400">{loading ? 'Cargando token…' : 'Sube una figura para el Canvas.'}</span></>}
        </div>
      )}
      {selected === 'token' && figure && figure !== token.img && <p className="text-xs text-slate-400">
        La ficha tiene otra figura. Pulsa «Token» para usarla en esta pieza.
      </p>}
      <input type="file" ref={input} hidden accept="image/png,image/webp,image/jpeg" aria-label={`Imagen del token de ${name}`} onChange={upload} />
      <div className="flex items-center justify-between gap-2">
        {(!token || figure) && <button type="button" className={actionStyle} disabled={busy} onClick={() => input.current?.click()}><Upload size={14} aria-hidden="true" />Subir token</button>}
        {onClose && <button type="button" className={`${actionStyle} ml-auto text-slate-400`} onClick={onClose}>Cerrar</button>}
      </div>
      {busy && <p role="status" className="text-xs text-slate-400">Preparando token…</p>}
      {notice && <p role="status" className="text-xs text-[#c8aa6e]">{notice}</p>}
      {error && <p role="alert" className="text-xs text-red-300">{error}</p>}
    </section>
  );
}
