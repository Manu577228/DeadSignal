import unittest
from simulation import World, evolve, act

class SimulationTests(unittest.TestCase):
    def test_elapsed(self):
        self.assertEqual(evolve(World(), 600).integrity, 90)
    def test_alignment_required(self):
        with self.assertRaises(ValueError):
            act(World(), "preserve")
    def test_resonance(self):
        self.assertEqual(act(act(World(), "align"), "preserve").ending, "RESONANCE")
    def test_terminal(self):
        w = act(World(), "release")
        self.assertEqual(evolve(w, 600), w)
        with self.assertRaises(ValueError):
            act(w, "align")
    def test_silence(self):
        self.assertEqual(act(World(), "disconnect").ending, "SILENCE")
    def test_invalid_time(self):
        with self.assertRaises(ValueError):
            evolve(World(), float("nan"))

if __name__ == "__main__":
    unittest.main()
