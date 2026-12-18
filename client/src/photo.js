const WIDTH = 800;
const HEIGHT = 600;

// Crops a photo to the shape shown on the menu and makes it small enough to load quickly on a phone.
// Drawing it again also leaves out what cameras hide in the file, like where it was taken.
// Fails if the browser can't open the file as a picture.
export async function preparePhoto(file) {
  const picture = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.max(WIDTH / picture.width, HEIGHT / picture.height);
  const width = picture.width * scale;
  const height = picture.height * scale;

  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff'; // behind see-through pictures
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.imageSmoothingQuality = 'high';
  context.drawImage(picture, (WIDTH - width) / 2, (HEIGHT - height) / 2, width, height);
  picture.close();

  const url = canvas.toDataURL('image/jpeg', 0.82);
  return { url, file: await (await fetch(url)).blob() };
}
