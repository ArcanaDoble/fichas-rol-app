"""Medidas iniciales de profundidad para los retratos del taller.

Opcional. No forma parte de la ejecución de Blender ni del juego. Acepta una
copia local de onnx-community/depth-anything-v2-small, onnx/model.onnx,
revisión 4472b7362082ad9968fee890ca0f1e5aca36b93d, en el primer argumento.
Requiere numpy, Pillow y onnxruntime. El archivo comprimido contiene cotas
de partida para los vértices, no pesos del modelo ni imágenes de los actores.
"""
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
SAMPLES = HERE / 'cotas_peanas.npz'
ART = HERE.parents[2] / 'services/patio-de-ceniza/original/arte'
# x, y, lado en la ilustración original en píxeles. Coinciden con el atlas
# de cunosDeMesa.portrait y con el recorte de los dos retratos de la mesa.
PORTRAITS = {
    'Ogro': ('bestiario/31afd81e5875ca3a199753a1.webp', 0, .018 * 640, .643 * 640),
    'Cíclope': ('bestiario/31c019a0e8464ab78c478f0f.webp', .075 * 640, .005 * 640, .897 * 640),
    'Trol': ('bestiario/c2b2f55583752604cd8dd160.webp', 0, .2 * 640, .55 * 640),
    'Duende': ('bestiario/feed43465c17184dcb65021a.webp', .255 * 640, .035 * 640, .745 * 640),
    'Goblin': ('goblin.webp', 0, 0, 560),
    'Bran': ('barbaro/bran.webp', 0, 18, 600),
}


def sample(field, u, v):
    """Interpolar las medidas en coordenadas normalizadas del retrato."""
    x = np.clip(u * (field.shape[1] - 1), 0, field.shape[1] - 1.0001)
    y = np.clip(v * (field.shape[0] - 1), 0, field.shape[0] - 1.0001)
    l, t = np.floor(x).astype('int32'), np.floor(y).astype('int32')
    fx, fy = x - l, y - t
    a = field[t, l] * (1 - fx) + field[t, l + 1] * fx
    b = field[t + 1, l] * (1 - fx) + field[t + 1, l + 1] * fx
    return a * (1 - fy) + b * fy


def measure(path):
    from PIL import Image
    from hashlib import sha256
    import onnxruntime as rt
    if sha256(path.read_bytes()).hexdigest() != 'afb6a5c28f3b6bf1618c6e43f02073ef9dfdc70e937502d51603e57b0a1df10c':
        raise ValueError('Modelo de profundidad distinto al de los moldes originales')
    opts = rt.SessionOptions()
    opts.intra_op_num_threads = 3
    opts.inter_op_num_threads = 1
    model = rt.InferenceSession(str(path), sess_options=opts, providers=['CPUExecutionProvider'])
    points = {}
    v, u = np.mgrid[0:1:161j, 0:1:161j]
    inside = (u - .5)**2 + (v - .5)**2 < .245
    for name, (art, x, y, size) in PORTRAITS.items():
        with Image.open(ART / art) as src:
            w, h = src.size
            shape = (518, 14 * round(37 * h / w))
            tensor = np.asarray(src.convert('RGB').resize(shape, Image.Resampling.BICUBIC)) / 255.
        tensor = ((tensor - [.485, .456, .406]) / [.229, .224, .225]).transpose(2, 0, 1)
        # Una segunda lectura en espejo reduce las asimetrías de la silueta.
        results = []
        for image, flip in ((tensor, 1), (tensor[:, :, ::-1], -1)):
            data = np.ascontiguousarray(image[None], dtype='float32')
            field = model.run(None, {'pixel_values': data})[0][0, :, ::flip]
            heights = sample(field, (x + u * size) / w, (y + v * size) / h)
            low, high = np.percentile(heights[inside], [2, 99.8])
            results.append((heights - low) / max(1e-5, high - low))
        points[name] = np.rint(np.clip(np.mean(results, axis=0), 0, 1) * 4095).astype('<u2')
        print(name, points[name].shape, flush=True)
    np.savez_compressed(SAMPLES, **points)


if __name__ == '__main__':
    import sys
    measure(Path(sys.argv[1]))
