export const tablePath = '/canvas-3d';

export function openPatio(mode) {
  const destination = mode === 'master' ? tablePath + '?direccion' : tablePath;
  window.open(destination, '_blank', 'noopener');
}

export function isLocalTableHost(hostname = window.location.hostname) {
  return ['localhost', '127.0.0.1', '[::1]'].includes(hostname);
}

export function showCanvas3DInMasterMenu(hostname) {
  return (
    process.env.NODE_ENV !== 'production' &&
    isLocalTableHost(hostname) &&
    process.env.REACT_APP_SHOW_CANVAS_3D_MENUS !== 'false'
  );
}

export function showCanvas3DInClass(hostname) {
  return (
    process.env.NODE_ENV !== 'production' &&
    process.env.REACT_APP_SHOW_CANVAS_3D_MENUS !== 'false' &&
    (isLocalTableHost(hostname) || process.env.NODE_ENV === 'development')
  );
}

export function invitationFrom(value = window.location.href) {
  try {
    const url = new URL(value.trim(), window.location.origin);
    const fragment = new URLSearchParams(url.hash.slice(1));
    return {
      roomId: url.searchParams.get('mesa') || '',
      invite: fragment.get('invitacion') || '',
    };
  } catch {
    return { roomId: '', invite: '' };
  }
}
export function tableLink(roomId, invite, origin = window.location.origin) {
  const url = new URL(tablePath, origin);
  url.searchParams.set('mesa', roomId);
  if (invite) url.hash = new URLSearchParams({ invitacion: invite }).toString();
  return url.href;
}
