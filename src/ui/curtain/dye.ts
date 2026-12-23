/**
 * The curtain takes its colour from a sleeve. Only the hue is used: the theme
 * decides how light it is, so it suits the room whatever the sleeve looks like.
 */
export async function dyeCurtain(url: string | null) {
  const { style } = document.documentElement;
  if (!url) return void style.removeProperty('--dye');
  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.src = url;
  try {
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const pen = canvas.getContext('2d', { willReadFrequently: true });
    pen?.drawImage(image, 0, 0, 1, 1);
    const [r, g, b] = pen?.getImageData(0, 0, 1, 1).data ?? [];
    style.setProperty('--dye', `rgb(${r} ${g} ${b})`);
  } catch {
    style.removeProperty('--dye');
  }
}
