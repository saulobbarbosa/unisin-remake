import React, { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";

import Style from "./perfil.module.css";

import ConquistaRescente from "../conquista-recente/ConquistaRecente";
import ModalEditarPerfil from "./modal-editar/Editar";

export default function TelaPerfil() {
    const [dadosUser, setDadosUser] = useState(null);
    const [materias, setMaterias] = useState([]);
    const [modalEditar, setModalEditar] = useState(false);
    const { alunoId } = useParams();

    const proprioUsuario = localStorage.getItem("id") === alunoId;

    useEffect(() => {
        const carregarMaterias = async () => {
            try {
                const response = await axios.get("/dadosJson/materias.json");
                setMaterias(response.data);
            } catch (error) {
                console.error("Erro ao carregar matérias", error);
            }
        }

        const carregarDados = async () => {
            try {
                const rota = proprioUsuario ? 
                    "/api/usuarios/me" : `/api/alunos/${alunoId}`;
                const response = await axios.get(rota, {
                    headers: {
                        Authorization: `Bearer ${localStorage.getItem("token")}`
                    }
                });
                if (!response) {
                    console.error("Usuário não encontrado para o ID:", alunoId);
                    return;
                }
                setDadosUser(response.data);
            } catch (error) {
                console.error("Erro ao Carregar dados", error);
            }
        }

        carregarDados();
        carregarMaterias();
    }, [alunoId, proprioUsuario]);

    return (
        <div className={Style.containerPerfil}>
            {/* Banner da Matéria */}
            <div className={Style.banner}
                style={{ background: dadosUser?.fundo || "#000" }}
            >
                <div className={Style.informacaoUser}>
                    <img src={dadosUser?.avatar || "/imgs/avatar-default.webp"} alt="Avatar"
                        style={{ border: `0.2rem solid ${dadosUser?.borda || "#000"}` }}
                    />
                    <div className={Style.textoInfo}>
                        <h1>{dadosUser?.nome}</h1>
                        <p>{dadosUser?.titulo ? `# ${dadosUser?.titulo}` : ""}</p>
                        <div className={Style.blocosInfo}>
                            <div className={Style.nivel}>
                                <i className="fa-solid fa-star"></i>
                                <span>Nível {dadosUser?.nivel}</span>
                            </div>
                            <div className={Style.moedas}>
                                <img src={require('../../../imgs/moeda.png')} alt="Icon de Moeda" />
                                <span>{dadosUser?.moedas}</span>
                            </div>
                        </div>
                    </div>
                </div>
                {proprioUsuario && (
                    <button className={Style.btnEditarPerfil}
                        onClick={() => { setModalEditar(true) }}
                    >
                        <i className="fa-solid fa-pencil"></i>
                        <p>Editar Perfil</p>
                    </button>
                )}
                {modalEditar && (
                    <ModalEditarPerfil
                        dadosUser={dadosUser}
                        fechar={() => setModalEditar(false)}
                        atualizarDados={(dadosAtualizados) => {
                            setDadosUser(prev => ({
                                ...prev,
                                ...dadosAtualizados
                            }));
                        }}
                    />
                )}
            </div>
            {/* Parte que Mostra as Matérias e as Conquistas */}
            <div className={Style.configParteBaixo}>
                {/* Parte de Exibir as Matérias */}
                <div className={Style.containerMateria}>
                    <h1>Progresso nas matérias</h1>
                    <div className={Style.divExibirMateria}>
                        {materias.map(materia => (
                            <div key={materia.id} className={Style.divMateria}>
                                <div className={Style.iconeMateria}
                                    style={{ backgroundColor: materia.background }}
                                >
                                    <i className={`fa-solid fa-${materia.icone}`}></i>
                                </div>
                                <div className={Style.infoMateria}>
                                    <h2>{materia.nome}</h2>
                                    <div className={Style.barraProgresso}>
                                        <div
                                            className={Style.progressoPreenchido}
                                            style={{ width: "50%" }}
                                        ></div>
                                    </div>
                                    <p>0% concluído</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
                {/* Parte de Exibir as Conquistas */}
                <ConquistaRescente />
            </div>
        </div>
    );
}