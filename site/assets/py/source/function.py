"""
Ce fichier regroupe toutes les fonctions qui ont été utilisées dans les notebooks.  
Elles servent de base de test à l'entraînement des modèles.  
Elles sont là pour entraîner les modèles à l'approximation de fonctions et à leur entraînement.  
"""

import numpy as np


def sin(x):
    """ 
    Fonction représentant la fonction sinus.

    - **x** : Valeur x mise en entrée  

    **Retourne** : La valeur de la fonction sinus pour un x passé en paramètre  
    """
    return np.sin(x)

def coefficients_conjugue_symetrique(x):
    """ 
    Fonction représentant la fonction mathématique à coefficients conjugués symétriques.

    - **x** : Valeur x mise en entrée  

    **Retourne** : La valeur de la fonction à coefficients conjugués symétriques pour un x passé en paramètre  
    """
    n_values = np.arange(-5, 6)
    c_n = np.array([
        2 * (0.05 + 0.05j) if n < 0 else (0 if n == 0 else 2 * (0.05 - 0.05j))
        for n in n_values
    ])
    fourier_sum = np.sum(c_n * np.exp(2j * n_values * x))
    f_value = np.real(fourier_sum)
    return f_value * 0.65


def sinusoidale_complexe(x):
    """ 
    Fonction représentant la fonction mathématique avec plusieurs fonctions sinusoïdales.

    - **x** : Valeur x mise en entrée  

    **Retourne** : La valeur de la fonction courante pour un x passé en paramètre  
    """
    return  0.5*np.cos(2 * x) - 0.3 * np.sin(4 * x)

def sinusoidale_complexe_2(x):
    """ 
    Fonction représentant la fonction mathématique avec plusieurs fonctions sinusoïdales.

    - **x** : Valeur x mise en entrée  

    **Retourne** : La valeur de la fonction courante pour un x passé en paramètre  
    """
    return 0.5 * np.cos(2 * x) - 0.3 * np.sin(4 * x) +  0.2 * np.sin(6 * x) 

def sinusoidale_complexe_3(x):
    """ 
    Fonction représentant la fonction mathématique avec plusieurs fonctions sinusoïdales.

    - **x** : Valeur x mise en entrée  

    **Retourne** : La valeur de la fonction courante pour un x passé en paramètre  
    """
    return (
        0.45 * np.cos(2 * x)
      - 0.25 * np.sin(4 * x)
      + 0.15 * np.cos(6 * x)
      - 0.10 * np.sin(8 * x)
      + 0.05 * np.cos(10 * x)
    )
