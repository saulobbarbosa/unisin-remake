import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";

import Style from "./trilha.module.css";

import ConquistaRecente from "../conquista-recente/ConquistaRecente";

const headers = () => ({
    Authorization: `Bearer ${localStorage.getItem("token")}`
});

export default function TelaTrilha() {
    const navigate = useNavigate();
    const { materia } = useParams();
    const [atividades, setAtividades] = useState([]);
    const [concluidasIds, setConcluidasIds] = useState(new Set());
    const [nivelNome, setNivelNome] = useState(null);
    const [backgroundAtual, setBackgroundAtual] = useState("linear-gradient(135deg, #006bed, #003b8e)");
    const [erro, setErro] = useState(null);

    const carregar = useCallback(async () => {
        try {
            setErro(null);
            const modulosRes = await axios.get("/api/modulos", { headers: headers() });
            const modulo = modulosRes.data.find(
                (item) => item.nome === decodeURIComponent(materia)
            );
            if (!modulo) {
                throw new Error("Matéria não encontrada");
            }

            const meusRes = await axios.get("/api/modulos/meus", { headers: headers() });
            const matricula = meusRes.data.find(
                (item) => item.id_modulo_ensino === modulo.id_modulo_ensino
            );
            if (!matricula) {
                navigate(`/aluno/${materia}/prova`, { replace: true });
                return;
            }

            setNivelNome(matricula.nivel_ensino?.nome);
            setBackgroundAtual(matricula.gradient || modulo.gradient || "linear-gradient(135deg, #006bed, #003b8e)");

            const [ativRes, conclRes] = await Promise.all([
                axios.get("/api/atividades", {
                    params: {
                        id_modulo_ensino: modulo.id_modulo_ensino,
                        id_nivel_ensino: matricula.id_nivel_ensino
                    },
                    headers: headers()
                }),
                axios.get("/api/atividades/concluidas", { headers: headers() })
            ]);
            setAtividades(ativRes.data);
            setConcluidasIds(new Set(conclRes.data.map((c) => c.id_atividade)));
        } catch (error) {
            console.error("Erro ao carregar trilha", error);
            setErro(
                error.response?.data?.erro
                || error.message
                || "Erro ao carregar trilha. Tente novamente."
            );
        }
    }, [materia, navigate]);

    useEffect(() => { carregar(); }, [carregar]);

    const total = atividades.length;
    const done = atividades.filter((a) => concluidasIds.has(a.id_atividade)).length;
    const pct = total > 0 ? Math.round(done / total * 100) : 0;

    return (
        <div className={Style.containerTrilha}>
            {/* Botão para o User voltar para Home */}
            <button className={Style.btnVoltar} onClick={() => { navigate(-1) }}>
                <i className="fa-solid fa-arrow-left"></i>
                <p>Voltar às matérias</p>
            </button>
            {erro && (
                <div>
                    <p>{erro}</p>
                    <button
                        className={Style.btnVoltar}
                        onClick={carregar}
                    >
                        <p>Tentar novamente</p>
                    </button>
                </div>
            )}
            {/* Banner da Matéria */}
            <div className={Style.banner}
                style={{ background: backgroundAtual }}
            >
                <div className={Style.efeitoBanner}></div>
                <div className={Style.divTexto}>
                    <p className={Style.subTitulo}>Matéria</p>
                    <h1>{decodeURIComponent(materia)}</h1>
                    <p>Nível {nivelNome} • {pct}% concluído</p>
                    <button
                        className={Style.btnProva}
                        onClick={() => navigate(`/aluno/${materia}/prova`)}
                    >
                        <p>Refazer avaliação</p>
                    </button>
                </div>
            </div>
            <div className={Style.configParteBaixo}>
                {/* Trilha/Lista de Atividade */}
                <div className={Style.divTrilha}>
                    <h1>Trilha de aprendizagem</h1>
                    <div className={Style.trilha}>
                        {atividades.map((atividade, index) => {
                            const concluida = concluidasIds.has(atividade.id_atividade);
                            const desbloqueada = index === 0 || concluidasIds.has(atividades[index - 1].id_atividade);
                            const disponivel = !concluida && desbloqueada;
                            return (
                                <div key={atividade.id_atividade}
                                    className={Style.divAtividade}
                                    style={index % 2 !== 0 ? { marginLeft: "8rem" } : {}}
                                    onClick={() => {
                                        if (!concluida && !disponivel) {
                                            return;
                                        }
                                        navigate(`/aluno/${materia}/atividade`, {
                                            state: {
                                                idAtividade: atividade.id_atividade,
                                                background: backgroundAtual
                                            }
                                        });
                                    }}
                                >
                                    <div className={`
                                        ${Style.divIcon}
                                        ${concluida || disponivel ? Style.divIconAtivado : Style.divIconDesativado}
                                    `}>
                                        {concluida || disponivel ?
                                            (<i className="fa-solid fa-play"></i>)
                                            :
                                            (<i className="fa-solid fa-lock"></i>)
                                        }
                                        <div className={Style.numAtividade}>
                                            <p>{index + 1}</p>
                                        </div>
                                    </div>
                                    <div className={Style.textoTrilha}>
                                        <h1>
                                            {concluida ?
                                                "Concluída"
                                                :
                                                disponivel ?
                                                    "Disponível agora"
                                                    :
                                                    "Bloqueada"
                                            }
                                        </h1>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
                {/* Parte das Conquistas */}
                <ConquistaRecente />
            </div>
        </div >
    );
}
