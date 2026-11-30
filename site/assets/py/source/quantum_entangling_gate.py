"""
Ce fichier regroupe toutes les portes quantiques complexes étudiées à travers différents notebooks avec différentes variantes entre numpy et torch.
"""

import numpy as np
import torch

class quantum_entangling_gate : 
    """Classe qui contient toutes les portes complexe."""

    def CNOT(qubit_controle, qubit_cible):
        """ 
        Fonction qui représente l'application de la porte CNOT.  

        - **qubit_controle** : Vecteur *np.array* de taille 2.  
        - **qubit_cible** : Vecteur *np.array* de taille 2.  

        **Retourne** : Retourne un *np.array* de taille 4x4 modifié par un produit matriciel avec la porte CNOT.  
        """

        # La matrice CNOT 
        CNOT = np.array([
            [1, 0, 0, 0], 
            [0, 1, 0, 0], 
            [0, 0, 0, 1], 
            [0, 0, 1, 0]
        ])

        return  CNOT @ np.kron(qubit_controle, qubit_cible)
    
    def CCNOT(qubit_controle_1,qubit_controle_2, qubit_cible):
        """ 
        Fonction qui représente l'application de la porte CCNOT.  

        - **qubit_controle_1** : Vecteur *np.array* de taille 2.
        - **qubit_controle_2** : Vecteur *np.array* de taille 2.  
        - **qubit_cible** : Vecteur *np.array* de taille 2.  

        **Retourne** : Retourne un *np.array*  modifié par un produit matriciel avec la porte CCNOT.  
        """


        CCNOT = np.array([
            [1, 0, 0, 0, 0, 0, 0, 0],
            [0, 1, 0, 0, 0, 0, 0, 0],
            [0, 0, 1, 0, 0, 0, 0, 0],
            [0, 0, 0, 1, 0, 0, 0, 0],
            [0, 0, 0, 0, 1, 0, 0, 0],
            [0, 0, 0, 0, 0, 1, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 1],
            [0, 0, 0, 0, 0, 0, 1, 0]
        ])


        return CCNOT @ np.kron(np.kron(qubit_controle_1, qubit_controle_2), qubit_cible)
    
    def CZ(qubit_controle, qubit_cible):
        """ 
        Fonction qui représente l'application de la porte CZ.  

        - **qubit_controle** : Vecteur *np.array* de taille 2.  
        - **qubit_cible** : Vecteur *np.array* de taille 2.  

        **Retourne** : Retourne un *np.array* modifié par un produit matriciel avec la porte CZ.  
        """


        # La matrice CNOT 
        CZ = np.array([
            [1, 0, 0, 0], 
            [0, 1, 0, 0], 
            [0, 0, 1, 0], 
            [0, 0, 0, -1]
        ])

        return  CZ @ np.kron(qubit_controle, qubit_cible)
    
    def SWAP(qubit_cible_1, qubit_cible_2):
        """ 
        Fonction qui représente l'application de la porte SWAP.  

        - **qubit_cible_1** : Vecteur *np.array* de taille 2.  
        - **qubit_cible_2** : Vecteur *np.array* de taille 2.  

        **Retourne** : Retourne un *np.array*  modifié par un produit matriciel avec la porte SWAP.  
        """

        # La matrice SWAP 
        swap = np.array([
            [1, 0, 0, 0], 
            [0, 0, 1, 0], 
            [0, 1, 0, 0], 
            [0, 0, 0, 1]
        ])

        return  np.kron(qubit_cible_1, qubit_cible_2) @ swap
    
    def ISWAP(qubit_cible_1, qubit_cible_2):
        """ 
        Fonction qui représente l'application de la porte ISWAP.  

        - **qubit_cible_1** : Vecteur *np.array* de taille 2.  
        - **qubit_cible_2** : Vecteur *np.array* de taille 2.  

        **Retourne** : Retourne un *np.array*  modifié par un produit matriciel avec la porte ISWAP.  
        """
        # La matrice ISWAP 
        swap = np.array([
            [1, 0, 0, 0], 
            [0, 0, 1j, 0], 
            [0, 1j, 0, 0], 
            [0, 0, 0, 1]
        ])

        return  np.kron(qubit_cible_1, qubit_cible_2) @ swap
    
    def CSWAP(qubit_controle,qubit_cible_1, qubit_cible_2):
        """
        Fonction qui représente l'application de la porte CSWAP.  

        - **qubit_controle** : Vecteur *np.array* de taille 2.  
        - **qubit_cible_1** : Vecteur *np.array* de taille 2.  
        - **qubit_cible_2** : Vecteur *np.array* de taille 2.  

        **Retourne** : Retourne un *np.array* modifié par un produit matriciel avec la porte CSWAP.  
        """


        CSWAP = np.array([
            [1, 0, 0, 0, 0, 0, 0, 0],
            [0, 1, 0, 0, 0, 0, 0, 0],
            [0, 0, 1, 0, 0, 0, 0, 0],
            [0, 0, 0, 1, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 1, 0, 0],
            [0, 0, 0, 0, 1, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 1],
            [0, 0, 0, 0, 0, 0, 1, 0]
        ])


        return CSWAP @ np.kron(qubit_controle,np.kron(qubit_cible_1, qubit_cible_2))
    
    def GHZ(qubit_cible_1, qubit_cible_2,qubit_cible_3):

        """
        Fonction qui représente l'application de la porte GHZ.  

        - **qubit_cible_1** : Vecteur *np.array* de taille 2.  
        - **qubit_cible_2** : Vecteur *np.array* de taille 2.  
        - **qubit_cible_3** : Vecteur *np.array* de taille 2.  

        **Retourne** : Retourne un *np.array* modifié par un produit matriciel avec la porte GHZ.  
        """

        GHZ = np.array([
            [1, 0, 0, 0, 0, 0, 0, 1],
            [0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0],
            [1, 0, 0, 0, 0, 0, 0, 1]
        ])


        return GHZ @ np.kron(np.kron(qubit_cible_1, qubit_cible_2),qubit_cible_3)
   
