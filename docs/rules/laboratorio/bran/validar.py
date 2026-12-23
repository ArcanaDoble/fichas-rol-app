"""Pruebas de los cálculos del cuaderno. Desde la raíz, python -B docs/rules/laboratorio/bran/validar.py."""

import unittest
from fractions import Fraction as F
from itertools import product

import contraste as c
import ensayo as e


class Cuaderno(unittest.TestCase):
    def test_pasos(self):
        self.assertEqual(e.angulo_barrido(True), {(3, 2)})
        self.assertEqual(e.angulo_barrido(False), set())
        self.assertEqual(e.arrollar((1, 1), (2, 2)), ((2, 2), (3, 3)))
        for flag in ("basico", "libre", "movil"):
            with self.assertRaises(ValueError):
                e.arrollar((1, 2), (2, 2), **{flag: False})
        for destino in ((1, 1), (1, 3)):
            with self.assertRaises(ValueError):
                e.arrollar((1, 1), destino)
        self.assertCountEqual(
            e.barridos(),
            [((4, 5), (2, 3)), ((4, 2, 3), (5,)), ((5, 3), (4, 2)), ((2, 5, 3), (4,))],
        )

    def test_finales(self):
        for modo in ("M", "B", "A"):
            self.assertEqual(e.escena(modo, 0, (4, 2)), e.Final((8, 5), 8, 0, 1, 0))
            self.assertEqual(e.escena(modo, 0, (4,)), e.Final((8,), 8, 2, 2, 1))
        self.assertEqual(e.escena("A", 1, (4,)), e.Final((12,), 12, 2, 1, 0))
        self.assertEqual(e.escena("A", 2, (4,)), e.Final((16,), 16, 2, 0, 0))
        self.assertEqual(e.escena("B", 1, (4, 2)), e.Final((10, 5), 8, 0, 1, 0))
        self.assertEqual(e.escena("B", 1, (6,)), e.Final((12,), 8, 0, 1, 0))
        self.assertEqual(e.escena("M", 1, (4,)), e.Final((12,), 8, 2, 2, 0))
        for modo, n, reparto in (("A", 3, (4,)), ("M", 2, (4,)), ("A", 1, (4, 2))):
            with self.assertRaises(ValueError):
                e.escena(modo, n, reparto)

    def test_rojos_conservan_la_cara(self):
        # Contar éxitos por umbral, sin usar golpe() ni vida_perdida().
        for n in range(3):
            resultados = list(product(range(1, 7), repeat=n))
            remate = queda = ambos = 0
            for dados in resultados:
                atacan = sum(4 + a + sum(dados) >= 12 for a in range(1, 9))
                viven = sum(3 + f + sum(dados) - 2 < 14 for f in range(1, 9))
                remate += atacan * 8
                queda += viven * 8
                ambos += atacan * viven
            ncasos = 64 * len(resultados)
            self.assertEqual(
                e.cruce(n), (F(remate, ncasos), 1 - F(queda, ncasos), F(ambos, ncasos))
            )

    def test_critico(self):
        # Con un d8 explosivo, 17 o más exige dos ochos naturales consecutivos.
        self.assertEqual(
            sum(p for v, _, p in c.hacha(1, True, 17) if v == 17), F(1, 64)
        )
        for n, limite in product(range(1, 4), (1, 7, 8, 12, 26)):
            for extra in (False, True):
                self.assertEqual(sum(p for _, _, p in c.hacha(n, extra, limite)), 1)
        self.assertFalse(any(v > 8 for v, _, _ in c.hacha(1, False, 24)))

    def test_decidir_despues_del_golpe(self):
        planes = e.planes((4, 2), 3, 2)
        self.assertEqual(len(planes), 9)
        self.assertEqual(e.mejores(planes), [((4,), 1)])
        self.assertEqual(
            [planes[(4,), n] for n in range(3)],
            [F(201, 256), F(1895, 2304), F(5303, 9216)],
        )
        self.assertEqual(max(e.planes((4, 2), 3, 0).values()), c.escena_libre("S"))
        self.assertEqual(planes[(4, 2), 0], F(3, 8))
        for modo, prob in zip(
            "SABM",
            (F(45, 64), F(1895, 2304), F(3315, 4096), F(234399, 262144)),
            strict=True,
        ):
            self.assertEqual(c.escena_libre(modo, reto=modo in ("B", "M")), prob)
            primero = c.escena_libre(modo, apertura="primero")
            self.assertEqual(primero, prob if modo == "A" else F(45, 64))
            for hp in (1, 2, 3, 8):
                r = c.escena_libre(modo, hp=hp, reto=modo in ("B", "M"))
                self.assertTrue(0 <= r <= 1)


if __name__ == "__main__":
    unittest.main()
