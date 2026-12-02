// Comprime a foto da nota no próprio celular para caber no Firestore
// (limite de ~1 MB por documento) sem precisar do Firebase Storage,
// que exige o plano pago Blaze.

export async function compressImage(file, { maxDim = 1600, maxChars = 700_000 } = {}) {
  if (!file || !file.type.startsWith('image/')) throw new Error('Escolha um arquivo de imagem.');
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('Não foi possível abrir esta imagem.'));
      i.src = url;
    });
    const w0 = img.naturalWidth, h0 = img.naturalHeight;
    let scale = Math.min(1, maxDim / Math.max(w0, h0));
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    for (let attempt = 0; attempt < 6; attempt++) {
      canvas.width = Math.max(1, Math.round(w0 * scale));
      canvas.height = Math.max(1, Math.round(h0 * scale));
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      for (const q of [0.72, 0.6, 0.5, 0.42]) {
        const data = canvas.toDataURL('image/jpeg', q);
        if (data.length <= maxChars) {
          return { data, width: canvas.width, height: canvas.height, bytes: Math.round(data.length * 0.75) };
        }
      }
      scale *= 0.75;
    }
    throw new Error('A foto ficou grande demais. Tente novamente mais de perto.');
  } finally {
    URL.revokeObjectURL(url);
  }
}
