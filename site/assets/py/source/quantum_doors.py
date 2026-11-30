"""
Ce fichier regroupe toutes les portes quantiques simples étudiées à travers différents notebooks avec différentes variantes entre numpy et torch.
"""

import numpy as np
import torch

class quantum_door: 
    """Classe qui contient toutes les portes simples."""

    def I(qubit):
        """ 
        Fonction qui représente l'application de la porte Identité.  

        - **qubit** : Vecteur *np.array* de taille 2.  

        **Retourne** : Retourne un *np.array* de taille 2 modifié par un produit matriciel avec la porte I.  
        """
        # On effectue un produit scalaire des deux matrices.
        return np.dot(np.array([[1, 0], [0, 1]]), qubit)

    # Définition de la matrice pour la porte X.
    X = np.array([[0, 1], [1, 0]])
    """Matrice PAULI-X."""

    def Pauli_X(qubit):
        """ 
        Fonction qui représente l'application de la porte PAULI-X.  

        - **qubit** : Vecteur *np.array* de taille 2.  

        **Retourne** : Retourne un *np.array* de taille 2 modifié par un produit matriciel avec la porte X.  
        """
        # On effectue un produit scalaire des deux matrices.
        return np.dot(quantum_door.X, qubit)

    # Définition de la matrice pour la porte Y.
    Y = np.array([[0, 1j], [-1j, 0]])
    """Matrice PAULI-Y."""

    def Pauli_Y(qubit):
        """ 
        Fonction qui représente l'application de la porte PAULI-Y.  

        - **qubit** : Vecteur *np.array* de taille 2.  

        **Retourne** : Retourne un *np.array* de taille 2 modifié par un produit matriciel avec la porte Y.  
        """
        # On effectue un produit scalaire des deux matrices.
        return np.dot(quantum_door.Y, qubit)

    # Définition de la matrice pour la porte Z.
    Z = np.array([[1, 0], [0, -1]])
    """Matrice PAULI-Z."""

    def Pauli_Z(qubit):
        """ 
        Fonction qui représente l'application de la porte PAULI-Z.  

        - **qubit** : Vecteur *np.array* de taille 2.  

        **Retourne** : Retourne un *np.array* de taille 2 modifié par un produit matriciel avec la porte Z.  
        """
        # On effectue un produit scalaire des deux matrices.
        return np.dot(quantum_door.Z, qubit)

    # Définition de la fonction pour la porte de Hadamard.
    def Hadamard(qubit):
        """ 
        Fonction qui représente l'application de la porte de Hadamard.  

        - **qubit** : Vecteur *np.array* de taille 2.  

        **Retourne** : Retourne un *np.array* de taille 2 modifié par un produit matriciel avec la porte de Hadamard.  
        """
        # Matrice de la porte de Hadamard.
        matrice = (1 / np.sqrt(2)) * np.array([[1, 1], [1, -1]])
        # On effectue un produit scalaire des deux.
        return np.dot(matrice, qubit)

    # Définition de la fonction pour la porte S.
    def S(qubit):
        """ 
        Fonction qui représente l'application de la porte S.  

        - **qubit** : Vecteur *np.array* de taille 2.  

        **Retourne** : Retourne un *np.array* de taille 2 modifié par un produit matriciel avec la porte S.  
        """
        # Matrice de la porte S.
        matrice = np.array([[1, 0], [0, 1j]])
        # On effectue un produit scalaire des deux.
        return np.dot(matrice, qubit)

    # Définition de la fonction pour la porte T.
    def T(qubit):
        """ 
        Fonction qui représente l'application de la porte T.  

        - **qubit** : Vecteur *np.array* de taille 2.  

        **Retourne** : Retourne un *np.array* de taille 2 modifié par un produit matriciel avec la porte T.  
        """
        # Matrice de la porte T.
        matrice = np.array([[1, 0], [0, np.exp(1j * np.pi / 4)]])
        # On effectue un produit scalaire des deux.
        return np.dot(matrice, qubit)



    # Définition de la fonction pour la porte RX

    def RX(qubit, theta):
        """
        Fonction qui représente l'application de la porte RX.  

        - **qubit** : Vecteur *np.array* de taille 2.  
        - **theta** : Valeur *float* à encoder dans le qubit.  

        **Retourne** : Retourne un *np.array* de taille 2 modifié par un produit matriciel avec la porte RX.  
        """

        # Matrice de la porte RX
        matrice = np.array([
            [np.cos(theta / 2), -1j * np.sin(theta / 2)],
            [-1j * np.sin(theta / 2), np.cos(theta / 2)]
        ])
        
        # On effectue un produit scalaire des deux matrices.
        return np.dot(matrice, qubit)


    # Définition de la fonction pour la porte RY

    def RY(qubit, theta):
        """
        Fonction qui représente l'application de la porte RY.  

        - **qubit** : Vecteur *np.array* de taille 2.  
        - **theta** : Valeur *float* à encoder dans le qubit.  

        **Retourne** : Retourne un *np.array* de taille 2 modifié par un produit matriciel avec la porte RY.  
        """

        # Matrice de la porte RY
        matrice = np.array([
            [np.cos(theta / 2), -np.sin(theta / 2)],
            [np.sin(theta / 2), np.cos(theta / 2)]
        ])
        
        # On effectue un produit scalaire des deux matrices.
        return np.dot(matrice, qubit)


    def RZ(qubit, theta):
        """
        Fonction qui représente l'application de la porte RZ.  

        - **qubit** : Vecteur *np.array* de taille 2.  
        - **theta** : Valeur *float* à encoder dans le qubit.  

        **Retourne** : Retourne un *np.array* de taille 2 modifié par un produit matriciel avec la porte RZ.  
        """
        
        # Matrice de la porte RZ
        matrice = np.array([
            [np.exp(-1j * theta / 2), 0],
            [0, np.exp(1j * theta / 2)]
        ])
        
        # On effectue un produit scalaire des deux matrices.
        return np.dot(matrice, qubit)


    def get_door_I():
        """
        Fonction qui retourne la porte Identité.  

        **Retourne** : Retourne un *np.array* de taille 2x2 représentant la porte Identité.  
        """

        return np.array([[1, 0], [0, 1]])


    def get_door_X():
        """
        Fonction qui retourne la porte X.  

        **Retourne** : Retourne un *np.array* de taille 2x2 représentant la porte X.  
        """

        return np.array([[0, 1], [1, 0]])


    def get_door_Y():
        """
        Fonction qui retourne la porte Y.  

        **Retourne** : Retourne un *np.array* de taille 2x2 représentant la porte Y.  
        """

        return np.array([[0, 1j], [-1j, 0]])


    def get_door_Z():
        """
        Fonction qui retourne la porte Z.  

        **Retourne** : Retourne un *np.array* de taille 2x2 représentant la porte Z.  
        """

        return np.array([[1, 0], [0, -1]])


    def get_door_hadamard():
        """
        Fonction qui retourne la porte de Hadamard.  

        **Retourne** : Retourne un *np.array* de taille 2x2 représentant la porte de Hadamard.  
        """

        return (1 / np.sqrt(2)) * np.array([[1, 1], [1, -1]])


    def get_door_S():
        """
        Fonction qui retourne la porte S.  

        **Retourne** : Retourne un *np.array* de taille 2x2 représentant la porte S.  
        """

        return np.array([[1, 0], [0, 1j]])


    def get_door_T():
        """
        Fonction qui retourne la porte T.  

        **Retourne** : Retourne un *np.array* de taille 2x2 représentant la porte T.  
        """

        return np.array([[1, 0], [0, np.exp(1j * np.pi / 4)]])


    def get_door_RX(theta):
        """
        Fonction qui retourne la porte RX.  

        - **theta** : Valeur *float* pour configurer la porte.  

        **Retourne** : Retourne un *np.array* de taille 2x2 représentant la porte RX.  
        """

        return np.array([
            [np.cos(theta / 2), -1j * np.sin(theta / 2)],
            [-1j * np.sin(theta / 2), np.cos(theta / 2)]
        ])


    def get_door_RY(theta):
        """
        Fonction qui retourne la porte RY.  
        
        - **theta** : Valeur *float* pour configurer la porte.  

        **Retourne** : Retourne un *np.array* de taille 2x2 représentant la porte RY.  
        """

        return np.array([
            [np.cos(theta / 2), -np.sin(theta / 2)],
            [np.sin(theta / 2), np.cos(theta / 2)]
        ])


    def get_door_RZ(theta):
        """
        Fonction qui retourne la porte RZ.  

        - **theta** : Valeur *float* pour configurer la porte.  
                
        **Retourne** : Retourne un *np.array* de taille 2x2 représentant la porte RZ.  
        """

        return np.array([
            [np.exp(-1j * theta / 2), 0],
            [0, np.exp(1j * theta / 2)]
        ])


    # Définition des matrices des portes quantiques
    torch_X = torch.tensor([[0, 1], [1, 0]], dtype=torch.complex64)
    """Matrice représentant la porte PAULI-X en *torch.Tensor*"""

    torch_Y = torch.tensor([[0, 1j], [-1j, 0]], dtype=torch.complex64)
    """Matrice représentant la porte PAULI-Y en *torch.Tensor*."""

    torch_Z = torch.tensor([[1, 0], [0, -1]], dtype=torch.complex64)
    """Matrice représentant la porte PAULI-Z en *torch.Tensor*"""

    torch_H = (1 / torch.sqrt(torch.tensor(2.0))) * torch.tensor([[1, 1], [1, -1]], dtype=torch.complex64)
    """Matrice représentant la porte de Hadamard en *torch.Tensor*"""

    @staticmethod
    def torch_I(qubit: torch.Tensor) -> torch.Tensor:
        """
        Fonction qui représente l'application de la porte Identité.

        La porte Identité ne modifie pas l'état du qubit. Elle est représentée par une matrice identitaire.

        - **qubit** : Vecteur *torch.Tensor* de taille 2.  

        **Retourne** : Retourne un *torch.Tensor* de taille 2 après application de la porte Identité.
        """
        matrix = torch.tensor([[1, 0], [0, 1]], dtype=torch.complex64, device=qubit.device)
        return torch.matmul(matrix, qubit)

    @staticmethod
    def torch_Pauli_X(qubit: torch.Tensor) -> torch.Tensor:
        """
        Fonction qui représente l'application de la porte PAULI-X.

        Cette porte correspond à l’inversion des états |0⟩ et |1⟩, elle joue le rôle d’une porte NOT quantique.

        - **qubit** : Vecteur *torch.Tensor* de taille 2.  

        **Retourne** : Retourne un *torch.Tensor* de taille 2 modifié par la porte PAULI-X.
        """
        return torch.matmul(quantum_door.torch_X.to(qubit.device), qubit)

    @staticmethod
    def torch_Pauli_Y(qubit: torch.Tensor) -> torch.Tensor:
        """
        Fonction qui représente l'application de la porte PAULI-Y.

        Cette porte effectue une rotation de π radians autour de l’axe Y de la sphère de Bloch.

        - **qubit** : Vecteur *torch.Tensor* de taille 2.  

        **Retourne** : Retourne un *torch.Tensor* de taille 2 modifié par la porte PAULI-Y.
        """
        return torch.matmul(quantum_door.torch_Y.to(qubit.device), qubit)

    @staticmethod
    def torch_Pauli_Z(qubit: torch.Tensor) -> torch.Tensor:
        """
        Fonction qui représente l'application de la porte PAULI-Z.

        Cette porte applique un déphasage à l’état du qubit, conservant |0⟩ mais modifiant |1⟩ en -|1⟩.

        - **qubit** : Vecteur *torch.Tensor* de taille 2.  

        **Retourne** : Retourne un *torch.Tensor* de taille 2 modifié par la porte PAULI-Z.
        """
        return torch.matmul(quantum_door.torch_Z.to(qubit.device), qubit)

    @staticmethod
    def torch_Hadamard(qubit: torch.Tensor) -> torch.Tensor:
        """
        Fonction qui représente l'application de la porte de Hadamard.

        Cette porte crée une superposition d’états à partir d’un état déterminé. Elle est essentielle dans les algorithmes quantiques.

        - **qubit** : Vecteur *torch.Tensor* de taille 2.  

        **Retourne** : Retourne un *torch.Tensor* de taille 2 après application de la porte Hadamard.
        """
        return torch.matmul(quantum_door.torch_H.to(qubit.device), qubit)

    @staticmethod
    def torch_RX(qubit: torch.Tensor, theta: torch.Tensor) -> torch.Tensor:
        """
        Fonction qui représente l'application de la porte de rotation RX.

        Cette porte effectue une rotation de l’état du qubit autour de l’axe X de la sphère de Bloch, avec un angle donné.

        - **qubit** : Vecteur *torch.Tensor* de taille 2.  
        - **theta** : Valeur *torch.Tensor* représentant l’angle de rotation.  

        **Retourne** : Retourne un *torch.Tensor* de taille 2 modifié par la porte RX.
        """
        matrix = torch.tensor([
            [torch.cos(theta / 2), -1j * torch.sin(theta / 2)],
            [-1j * torch.sin(theta / 2), torch.cos(theta / 2)]
        ], dtype=torch.complex64, device=qubit.device)
        return torch.matmul(matrix, qubit)

    @staticmethod
    def torch_RY(qubit: torch.Tensor, theta: torch.Tensor) -> torch.Tensor:
        """
        Fonction qui représente l'application de la porte de rotation RY.

        Cette porte effectue une rotation de l’état du qubit autour de l’axe Y de la sphère de Bloch.

        - **qubit** : Vecteur *torch.Tensor* de taille 2.  
        - **theta** : Valeur *torch.Tensor* représentant l’angle de rotation.  

        **Retourne** : Retourne un *torch.Tensor* de taille 2 modifié par la porte RY.
        """
        matrix = torch.tensor([
            [torch.cos(theta / 2), -torch.sin(theta / 2)],
            [torch.sin(theta / 2), torch.cos(theta / 2)]
        ], dtype=torch.complex64, device=qubit.device)
        return torch.matmul(matrix, qubit)

    @staticmethod
    def torch_RZ(qubit: torch.Tensor, theta: torch.Tensor) -> torch.Tensor:
        """
        Fonction qui représente l'application de la porte de rotation RZ.

        Cette porte effectue une rotation de l’état du qubit autour de l’axe Z de la sphère de Bloch.

        - **qubit** : Vecteur *torch.Tensor* de taille 2.  
        - **theta** : Valeur *torch.Tensor* représentant l’angle de rotation.  

        **Retourne** : Retourne un *torch.Tensor* de taille 2 modifié par la porte RZ.
        """
        matrix = torch.tensor([
            [torch.exp(-1j * theta / 2), 0],
            [0, torch.exp(1j * theta / 2)]
        ], dtype=torch.complex64, device=qubit.device)
        return torch.matmul(matrix, qubit)
