import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

import Style from "./homeAluno.module.css";

const headers = () => ({
    Authorization: `Bearer ${localStorage.getItem("token")}`
});

export default function TelaHomeAluno() {
    const navigate = useNavigate();
    const nomeUser = localStorage.getItem("nomeUser");
    const [materias, setMaterias] = useState([]);
    const [meus, setMeus] = useState([]);
    const [erro, setErro] = useState(null);

    const carregarMaterias = async () => {
        try {
            const [modulosRes, meusRes] = await Promise.all([
                axios.get("/api/modulos", { headers: headers() }),
                axios.get("/api/modulos/meus", { headers: headers() })
            ]);
            setMaterias(modulosRes.data);
            setMeus(meusRes.data);
        } catch (error) {
            console.error("Erro ao carregar matérias", error);
            setErro("Erro ao carregar matérias. Tente novamente.");
        }
    };

    useEffect(() => {
        carregarMaterias();
    }, []);

    return (
        <div className={Style.containerHomeAluno}>
            {/* Parte de Cima da Tela */}
            <div className={Style.tituloHomeAluno}>
                <div className={Style.badgeHomeAluno}>
                    <i className="fa-solid fa-certificate"></i>
                    <p>Olá, {nomeUser}!</p>
                </div>
                <h1>Escolha uma matéria para estudar</h1>
                <p>Cada matéria tem sua própria trilha, missões e conquistas.</p>
            </div>
            {erro && <p>{erro}</p>}
            {/* Parte de Baixo da Tela */}
            <div className={Style.divMaterias}>
                {materias.map(materia => {
                    const matricula = meus.find(
                        (item) => item.id_modulo_ensino === materia.id_modulo_ensino
                    );
                    return (
                        <div
                            key={materia.id_modulo_ensino}
                            className={Style.cardMateria}
                            onClick={() => {
                                if (matricula) {
                                    navigate(`/aluno/${materia.nome}`, {
                                        state: {
                                            idMateria: materia.id_modulo_ensino
                                        }
                                    });
                                } else {
                                    navigate(`/aluno/${materia.nome}/prova`);
                                }
                            }}
                        >
                            <div className={Style.iconeMateria}
                                style={{ backgroundColor: materia.background }}
                            >
                                <i className={`fa-solid fa-${materia.icone}`}></i>
                            </div>
                            <h2 className={Style.tituloMateria}>{materia.nome}</h2>
                            <div className={Style.badgeCard}>
                                {matricula
                                    ? <p>Level: {matricula.nivel_ensino.nome}</p>
                                    : <p>Defina seu nível</p>
                                }
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
