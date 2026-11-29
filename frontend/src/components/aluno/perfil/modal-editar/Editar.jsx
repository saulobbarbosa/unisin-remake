import React, { useState } from "react";
import axios from "axios";

import Style from "./editar.module.css";

export default function ModalEditarPerfil({ dadosUser, fechar, atualizarDados }) {
    const [dadosPerfil, setDadosPerfil] = useState({
        nome: dadosUser?.nome || "",
        email: dadosUser?.email || "",
        dt_nasc: dadosUser?.dt_nasc || ""
    });

    const capturarValores = (e) => {
        const { name, value } = e.target;
        setDadosPerfil(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const editarPerfil = async (e) => {
        e.preventDefault();
        try {
            const response = await axios.put("/api/alunos/me", dadosPerfil, {
                headers: {
                    Authorization: `Bearer ${localStorage.getItem("token")}`
                }
            });
            console.log("Perfil atualizado:", response.data);
            atualizarDados(response.data);
            localStorage.setItem("nomeUser", response.data.nome);
            window.dispatchEvent(new Event("atualizaHeader"));
            fechar();
        } catch (error) {
            console.error("Erro ao editar perfil:", error);
        }
    };

    return (
        <div className={Style.overlay}>
            <div className={Style.modalEditar}>
                <button className={Style.btnFechar} onClick={fechar}>
                    <i className="fa-solid fa-x" style={{ fontSize: "1.2rem", color: "#000" }}></i>
                </button>
                <div className={Style.iconeUsuario}>
                    <i className="fa-solid fa-user-pen"></i>
                </div>
                <h2>Editar perfil</h2>
                <p className={Style.subtitulo}>
                    Atualize seus dados pessoais
                </p>
                <form
                    className={Style.formCadastro}
                    onSubmit={editarPerfil}
                >
                    <label>Nome completo</label>
                    <div className={Style.inputIcon}>
                        <i className="fa-regular fa-user"></i>
                        <input type="text" name="nome" placeholder="Seu nome"
                            value={dadosPerfil.nome}
                            onChange={capturarValores}
                            required
                        />
                    </div>
                    <label>Data de nascimento</label>
                    <div className={Style.inputIcon}>
                        <i className="fa-regular fa-calendar"></i>
                        <input type="date" name="dt_nasc"
                            value={dadosPerfil.dt_nasc}
                            onChange={capturarValores}
                            required
                        />
                    </div>
                    <label>E-mail</label>
                    <div className={Style.inputIcon}>
                        <i className="fa-regular fa-envelope"></i>
                        <input
                            type="email" name="email" placeholder="voce@exemplo.com"
                            value={dadosPerfil.email}
                            onChange={capturarValores}
                            required
                        />
                    </div>
                    <button type="submit" className={Style.btnSalvar}>
                        Salvar alterações
                    </button>
                </form>
            </div>
        </div>
    );
}