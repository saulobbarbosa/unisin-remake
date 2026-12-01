import React, { useState } from "react";
import axios from "axios";

import Style from "./adicionar.module.css";

export default function CompModalAdicionar({ setModalAdicionar, dadosAmigos, carregarDados }) {
    const [pesquisa, setPesquisa] = useState("");
    const [usuariosEncontrados, setUsuariosEncontrados] = useState([]);

    const buscarUsuarios = async () => {
        try {
            const response = await axios.get(
                `/api/amigos/buscar?nome=${encodeURIComponent(pesquisa)}`,
                {
                    headers: {
                        Authorization: `Bearer ${localStorage.getItem("token")}`
                    }
                }
            );
            setUsuariosEncontrados(response.data);
        } catch (error) {
            console.error("Erro ao Buscar Amigo: ", error);
        }
    }

    const adicionarAmigo = async (idAmigo) => {
        try {
            await axios.post("/api/amigos", { id_amigo: idAmigo }, {
                headers: {
                    Authorization: `Bearer ${localStorage.getItem("token")}`
                }
            });
            carregarDados();
        } catch (error) {
            console.error("Erro ao Adicionar Amigo: ", error);
        }
    }

    return (
        <div className={Style.modal}>
            <div className={Style.modalConteudo}>
                <h2>Adicionar amigos</h2>
                <div className={Style.modalInputPesquisa}>
                    <input type="text" placeholder="Pesquisar por nome ou e-mail..."
                        value={pesquisa} onChange={(e) => setPesquisa(e.target.value)}
                    />
                    <button onClick={buscarUsuarios}>
                        <i className="fa-solid fa-magnifying-glass"></i>
                        Buscar
                    </button>
                </div>
                {usuariosEncontrados.filter(usuario =>
                    !dadosAmigos.some(
                        amigo => String(amigo.id_usuario) === String(usuario.id_usuario)
                    )).map(usuario => (
                        <div key={usuario.id_usuario} className={Style.cardAmigo}>
                            <div className={Style.avatarAmigo}>
                                <img src={usuario?.avatar || "/imgs/avatar-default.webp"}
                                    alt="Avatar do User Encontrado"
                                    style={{ border: `0.2rem solid ${usuario?.borda}` }}
                                />
                            </div>
                            <div className={Style.infoAmigo}>
                                <h3>{usuario.nome}</h3>
                                <span className={Style.nivelAmigo}>
                                    <i className="fa-solid fa-star"></i>
                                    Nv. {usuario?.nivel}
                                </span>
                            </div>
                            <button
                                className={Style.btnAdicionarUsuario}
                                onClick={() => { adicionarAmigo(usuario.id_usuario) }}
                            >
                                Adicionar
                            </button>
                        </div>
                    ))}
                <button className={Style.btnFechar}
                    onClick={() => setModalAdicionar(false)}
                >
                    Fechar
                </button>
            </div>
        </div>
    );
}