import imageCompression from 'browser-image-compression';

export const compressImage = async (file) => {
  const options = {
    maxSizeMB: 0.4,              // equilibrio calidad/peso
    maxWidthOrHeight: 1200,     // buena resolución para catálogo
    useWebWorker: true,
    fileType: 'image/jpeg'      // 🔥 IMPORTANTE: evita .blob y problemas
  };

  try {
    const compressedFile = await imageCompression(file, options);

    // 🔥 asegura extensión correcta
    const fixedFile = new File(
      [compressedFile],
      file.name.replace(/\.\w+$/, '.jpg'),
      { type: 'image/jpeg' }
    );

    return fixedFile;
  } catch (error) {
    console.error('Error comprimiendo imagen:', error);
    return file;
  }
};

