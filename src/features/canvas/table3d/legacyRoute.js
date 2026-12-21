function isLegacyCanvasEntry(params) {
  return (
    params.get('motor') === 'noma' ||
    /^[\w-]{12,100}$/.test(params.get('mesa') || '')
  );
}

module.exports = { isLegacyCanvasEntry };
