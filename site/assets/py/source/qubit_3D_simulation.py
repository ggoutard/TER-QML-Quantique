"""
Fichier regroupant toutes les fonctions nécessaires à la mise en place de la visualisation de la simulation quantique.
"""

import numpy as np
import matplotlib.pyplot as plt
from mpl_toolkits.mplot3d import Axes3D
from matplotlib.animation import FuncAnimation, FFMpegWriter
from source.quantum_utils import *
import cmath
import math

def bloch_coordinates(theta_val, phi_val):
    """
    Calcule les coordonnées (x, y, z) du vecteur de Bloch à partir des angles theta et phi.

    - **theta_val** : angle polaire *float)*, souvent utilisé pour représenter l'angle d'inclinaison.
    - **phi_val**   : angle azimutal *float*, représentant la rotation autour de l'axe Z.


    **retourne** : un triplet de coordonnées de type *float* du vecteur sur la sphère de Bloch.
    """

    x = np.sin(theta_val) * np.cos(phi_val)
    y = np.sin(theta_val) * np.sin(phi_val)
    z = np.cos(theta_val)
    return x, y, z

def bloch_coordinates_qubit(qubit):
    """
    Calcule les coordonnées (x, y, z) du vecteur de Bloch associé à un qubit donné.

    - **qubit** : état quantique du qubit (type dépendant du backend), à partir duquel
                 on peut extraire les angles polaires et azimutaux via des fonctions dédiées.

    **retourne** : un triplet de coordonnées de type *float* correspondant à la représentation
                     du qubit sur la sphère de Bloch.
    """
    t = quantum.theta(qubit)
    p = quantum.phi(qubit)
    return bloch_coordinates(t, p)

def configure_3d_axes(ax, title):
    """
    Fonction qui trace un qubit sur un axe precis avec un titre mis en paramtre
    
    - **ax** : objet *matplotlib.axes.Axes* utilisé pour configurer et afficher le graphique.
    - **title** : chaîne de caractères à afficher en titre du graphique.
    """
    u = np.linspace(0, 2 * np.pi, 60)
    v = np.linspace(0, np.pi, 30)
    x_sphere = np.outer(np.cos(u), np.sin(v))
    y_sphere = np.outer(np.sin(u), np.sin(v))
    z_sphere = np.outer(np.ones(np.size(u)), np.cos(v))
    ax.plot_wireframe(x_sphere, y_sphere, z_sphere, color='black', alpha=0.8,
                      rstride=4, cstride=4, linewidth=1.5)
    
    ax.set_xticks([]); ax.set_yticks([]); ax.set_zticks([])
    ax.xaxis.pane.set_visible(False)
    ax.yaxis.pane.set_visible(False)
    ax.zaxis.pane.set_visible(False)
    ax.grid(False)
    ax._axis3don = False

    ax.quiver(0, 0, 0, 1.2, 0, 0, color='red', lw=2.5, arrow_length_ratio=0.1)
    ax.quiver(0, 0, 0, 0, 1.2, 0, color='green', lw=2.5, arrow_length_ratio=0.1)
    ax.quiver(0, 0, 0, 0, 0, 1.2, color='blue', lw=2.5, arrow_length_ratio=0.1)

    ax.text(1.3, 0, 0, "X", color="red", fontsize=14, fontweight="bold")
    ax.text(0, 1.3, 0, "Y", color="green", fontsize=14, fontweight="bold")
    ax.text(0, 0, 1.3, "Z", color="blue", fontsize=14, fontweight="bold")

    zoom = 1.2
    ax.set_xlim([-zoom, zoom])
    ax.set_ylim([-zoom, zoom])
    ax.set_zlim([-zoom, zoom])
    ax.set_box_aspect([1, 1, 1])
    ax.set_title(title, fontsize=16)

def plot_bloch_state_qubit(ax, qubit, title):
    """
    Affiche le vecteur de Bloch d’un qubit donné sur un repère 3D.

    - **ax**    : objet *matplotlib.axes.Axes* avec projection 3D, utilisé pour dessiner.
    - **qubit** : état quantique du qubit à représenter.
    - **title** : chaîne de caractères à afficher comme titre de la figure.
    """

    configure_3d_axes(ax, title)
    x, y, z = bloch_coordinates_qubit(qubit)
    ax.plot([0, x], [0, y], [0, z], lw=4, color='magenta',
            marker='o', markersize=8)

def plot_combined_snapshots(qubit_initial, qubit_final, image_title):
    """
    Affiche côte à côte les états de Bloch initial et final de deux qubits.

    - **qubit_initial** : qubit à représenter dans l’état initial.
    - **qubit_final**   : qubit à représenter dans l’état final.
    - **image_title**   : titre principal affiché en haut de la figure.
    """
    fig = plt.figure(figsize=(14, 7))
    ax1 = fig.add_subplot(121, projection='3d')
    plot_bloch_state_qubit(ax1, qubit_initial, "État initial")
    ax2 = fig.add_subplot(122, projection='3d')
    plot_bloch_state_qubit(ax2, qubit_final, "État final")
    fig.suptitle(image_title, fontsize=18)
    plt.show()

def animate_movement(qubit_initial, qubit_final, video_title, video_filename, total_frames=200):
    """
    Crée une animation du mouvement du vecteur de Bloch entre deux états.

    - **qubit_initial**  : état de départ du qubit.
    - **qubit_final**    : état d’arrivée du qubit.
    - **video_title**    : titre de l’animation (affiché dans la figure).
    - **video_filename** : nom du fichier vidéo de sortie (.mp4).
    - **total_frames**   : nombre d’images dans l’animation (par défaut : 200).
    """
    fig = plt.figure(figsize=(8, 8))
    ax = fig.add_subplot(111, projection='3d')
    configure_3d_axes(ax, video_title)

    theta_i = quantum.theta(qubit_initial)
    phi_i = quantum.phi(qubit_initial)
    theta_f = quantum.theta(qubit_final)
    phi_f = quantum.phi(qubit_final)

    x0, y0, z0 = bloch_coordinates(theta_i, phi_i)
    line, = ax.plot([0, x0], [0, y0], [0, z0], lw=4, color='magenta',
                    marker='o', markersize=8)
    info_text = ax.text(-1, -1, 1.3, "", fontsize=12, color='darkblue')

    u_inner = np.linspace(0, 2 * np.pi, 60)
    v_inner = np.linspace(0, np.pi, 30)
    sphere_surf = None

    def update(frame):
        nonlocal sphere_surf
        prog = frame / (total_frames - 1)
        theta_curr = theta_i + prog * (theta_f - theta_i)
        phi_curr   = phi_i   + prog * (phi_f - phi_i)
        x, y, z  = bloch_coordinates(theta_curr, phi_curr)
        line.set_data([0, x], [0, y])
        line.set_3d_properties([0, z])
        
        current_qubit = [np.cos(theta_curr/2), np.exp(1j * phi_curr) * np.sin(theta_curr/2)]
        prob1 = np.sin(theta_curr/2)**2
        sphere_radius = np.clip(prob1, 0.1, 1.0)
        
        x_inner = sphere_radius * np.outer(np.cos(u_inner), np.sin(v_inner))
        y_inner = sphere_radius * np.outer(np.sin(u_inner), np.sin(v_inner))
        z_inner = sphere_radius * np.outer(np.ones(np.size(u_inner)), np.cos(v_inner))
        if sphere_surf is not None:
            sphere_surf.remove()
        sphere_surf = ax.plot_surface(x_inner, y_inner, z_inner, color='orange', alpha=0.5)
        info_text.set_text(
            f"φ = {np.degrees(phi_curr):.2f}°    θ = {np.degrees(theta_curr):.2f}°\n"
            f"P(|0⟩) = {quantum.P0(current_qubit):.2f}%    P(|1⟩) = {quantum.P1(current_qubit):.2f}%\n\n\n"
        )
        return line, sphere_surf, info_text

    ani = FuncAnimation(fig, update, frames=np.arange(total_frames), interval=50, blit=False)
    writer = FFMpegWriter(fps=30)
    ani.save(video_filename, writer=writer)
    plt.close(fig)

def show_animation(qubit_initial, qubit_final, video_title, total_frames=200):
    """
    Affiche en direct une animation du passage du qubit d’un état initial à un état final
    sur la sphère de Bloch, sans enregistrer de vidéo.
    - **qubit_initial** : état de départ du qubit.
    - **qubit_final**   : état d’arrivée du qubit.
    - **video_title**   : titre affiché dans la figure.
    - **total_frames**  : nombre total de frames à jouer (défaut : 200).
    """
    fig = plt.figure(figsize=(8, 8))
    ax = fig.add_subplot(111, projection='3d')
    configure_3d_axes(ax, video_title)

    theta_i = quantum.theta(qubit_initial)
    phi_i   = quantum.phi(qubit_initial)
    theta_f = quantum.theta(qubit_final)
    phi_f   = quantum.phi(qubit_final)

    x0, y0, z0 = bloch_coordinates(theta_i, phi_i)
    line, = ax.plot([0, x0], [0, y0], [0, z0], lw=4, color='magenta', marker='o', markersize=8)
    info_text = ax.text(-1, -1, 1.3, "", fontsize=12, color='darkblue')

    u_inner = np.linspace(0, 2 * np.pi, 60)
    v_inner = np.linspace(0, np.pi, 30)
    sphere_surf = None

    def update(frame):
        nonlocal sphere_surf
        prog = frame / (total_frames - 1)
        theta_curr = theta_i + prog * (theta_f - theta_i)
        phi_curr   = phi_i   + prog * (phi_f - phi_i)
        x, y, z  = bloch_coordinates(theta_curr, phi_curr)
        line.set_data([0, x], [0, y])
        line.set_3d_properties([0, z])
        current_qubit = [np.cos(theta_curr/2), np.exp(1j * phi_curr) * np.sin(theta_curr/2)]
        prob1 = np.sin(theta_curr/2)**2
        zoom = 1.2
        sphere_radius = max(0.1, (prob1 - 0.1) / zoom)
        x_inner = sphere_radius * np.outer(np.cos(u_inner), np.sin(v_inner))
        y_inner = sphere_radius * np.outer(np.sin(u_inner), np.sin(v_inner))
        z_inner = sphere_radius * np.outer(np.ones(np.size(u_inner)), np.cos(v_inner))
        if sphere_surf:
            sphere_surf.remove()
        sphere_surf = ax.plot_surface(x_inner, y_inner, z_inner, color='orange', alpha=0.5)
        info_text.set_text(
            f"φ = {np.degrees(phi_curr):.2f}°    θ = {np.degrees(theta_curr):.2f}°\n"
            f"P(|0⟩) = {quantum.P0(current_qubit):.2f}%    P(|1⟩) = quantum.{P1(current_qubit):.2f}%"
        )
        return line, sphere_surf, info_text

    ani = FuncAnimation(fig, update, frames=np.arange(total_frames), interval=50, blit=False)
    plt.show()
