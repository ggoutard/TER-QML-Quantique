"""Petit remplaçant de PyTorch pour le navigateur, fondé sur NumPy.

PyTorch n'existe pas en WebAssembly. Ce module couvre les fonctions qu'utilisent la bibliothèque
du cours et les notebooks (tenseurs, portes, fonctions mathématiques). Il ne calcule pas de
gradients : backward() et les optimiseurs torch.optim lèvent une erreur explicite.
"""
import numpy as _np

MESSAGE_AUTOGRAD = ("L'entraînement par autograd de PyTorch (backward, torch.optim) n'est pas disponible "
                    "dans le navigateur : ce « torch » de remplacement, fondé sur NumPy, ne calcule pas de gradients. "
                    "Les modèles NumPy des chapitres 9 et 12 (AdamOptimizer) fonctionnent, eux.")

complex64, complex128, cfloat, cdouble = _np.complex64, _np.complex128, _np.complex64, _np.complex128
float32, float64, float, double = _np.float32, _np.float64, _np.float32, _np.float64
int32, int64, long, bool = _np.int32, _np.int64, _np.int64, _np.bool_
pi = _np.pi


class Tensor(_np.ndarray):
    requires_grad = False
    grad = None
    device = "cpu"
    is_cuda = False

    def __new__(cls, data, dtype=None):
        return _np.asarray(data, dtype=dtype).view(cls)

    def __array_finalize__(self, obj):
        pass

    def __array_wrap__(self, obj, context=None, return_scalar=False):
        # les réductions (sum, mean…) restent des tenseurs, comme dans PyTorch
        return _np.asarray(obj).view(Tensor)

    def item(self): return _np.asarray(self).reshape(-1)[0].item()
    def numpy(self): return _np.asarray(self)
    def tolist(self): return _np.asarray(self).tolist()
    def detach(self): return self
    def clone(self): return self.copy()
    def cpu(self): return self
    def to(self, *a, **k): return self
    def dim(self): return self.ndim
    def numel(self): return self.size if isinstance(self.size, int) else int(_np.prod(self.shape))
    def requires_grad_(self, v=True): return self
    def backward(self, *a, **k): raise NotImplementedError(MESSAGE_AUTOGRAD)
    def unsqueeze(self, d): return _np.expand_dims(self, d)
    def squeeze(self, d=None): return _np.squeeze(self) if d is None else _np.squeeze(self, d)
    def __repr__(self): return "tensor(" + _np.array2string(_np.asarray(self), separator=", ") + ")"


def tensor(data, dtype=None, requires_grad=False, device=None): return Tensor(_np.array(data), dtype)
def from_numpy(a): return Tensor(a)
def as_tensor(a, dtype=None, device=None): return Tensor(a, dtype)
def is_tensor(x): return isinstance(x, Tensor)
def equal(a, b): return _np.array_equal(_np.asarray(a), _np.asarray(b))
def complex(re, im): return Tensor(_np.asarray(re) + 1j * _np.asarray(im))
def eye(n, m=None, dtype=None, **k): return Tensor(_np.eye(n, m), dtype)
def zeros(*s, dtype=None, **k): return Tensor(_np.zeros(s[0] if len(s) == 1 and isinstance(s[0], (tuple, list)) else s), dtype)
def ones(*s, dtype=None, **k): return Tensor(_np.ones(s[0] if len(s) == 1 and isinstance(s[0], (tuple, list)) else s), dtype)
def rand(*s, dtype=None, **k): return Tensor(_np.random.rand(*(s[0] if len(s) == 1 and isinstance(s[0], (tuple, list)) else s)), dtype)
def randn(*s, dtype=None, **k): return Tensor(_np.random.randn(*(s[0] if len(s) == 1 and isinstance(s[0], (tuple, list)) else s)), dtype)
def linspace(a, b, n, **k): return Tensor(_np.linspace(a, b, n))
def stack(ts, dim=0): return Tensor(_np.stack([_np.asarray(t) for t in ts], axis=dim))
def cat(ts, dim=0): return Tensor(_np.concatenate([_np.asarray(t) for t in ts], axis=dim))
def kron(a, b): return Tensor(_np.kron(a, b))
def vdot(a, b): return Tensor(_np.vdot(a, b))
def matmul(a, b): return Tensor(_np.matmul(a, b))
def real(x): return Tensor(_np.real(x))
def imag(x): return Tensor(_np.imag(x))
def conj(x): return Tensor(_np.conj(x))
def angle(x): return Tensor(_np.angle(x))
def acos(x): return Tensor(_np.arccos(x))
def rad2deg(x): return Tensor(_np.rad2deg(x))
def deg2rad(x): return Tensor(_np.deg2rad(x))
for _nom in ("sin", "cos", "tan", "exp", "log", "abs", "sqrt", "sum", "mean", "max", "min", "argmax", "round"):
    globals()[_nom] = (lambda f: lambda x, *a, **k: Tensor(f(x, *a, **k)))(getattr(_np, _nom))


class no_grad:
    def __enter__(self): return self
    def __exit__(self, *a): return False
    def __call__(self, f): return f


class device(str):
    pass


class cuda:
    @staticmethod
    def is_available(): return False


def manual_seed(s): _np.random.seed(s)


class _Optimiseur:
    def __init__(self, params=None, lr=0.01, **k): self.param_groups = [{"params": list(params or []), "lr": lr}]
    def zero_grad(self, *a, **k): pass
    def step(self, *a, **k): raise NotImplementedError(MESSAGE_AUTOGRAD)


class _Optim:
    Adam = Adagrad = SGD = RMSprop = _Optimiseur


optim = _Optim()


class _Module:
    def __init__(self, *a, **k): pass
    def parameters(self): return [v for v in vars(self).values() if isinstance(v, Tensor)]
    def register_buffer(self, nom, valeur, persistent=True): setattr(self, nom, valeur)
    def register_parameter(self, nom, valeur): setattr(self, nom, valeur)
    def named_parameters(self): return [(k, v) for k, v in vars(self).items() if isinstance(v, Tensor)]
    def to(self, *a, **k): return self
    def zero_grad(self, *a, **k): pass
    def __call__(self, *a, **k): return self.forward(*a, **k)
    def train(self, mode=True): return self
    def eval(self): return self


class _Nn:
    Module = _Module
    @staticmethod
    def Parameter(t, requires_grad=True): return Tensor(t)
    class MSELoss:
        def __call__(self, a, b): return Tensor(_np.mean(_np.abs(_np.asarray(a) - _np.asarray(b)) ** 2))


nn = _Nn()
import sys as _sys
_sys.modules["torch.nn"] = nn
_sys.modules["torch.optim"] = optim
_sys.modules["torch.cuda"] = cuda
