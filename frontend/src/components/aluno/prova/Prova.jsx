import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";

import Style from "./prova.module.css";

const headers = () => ({
    Authorization: `Bearer ${localStorage.getItem("token")}`
});

export default function TelaProva() {
    const navigate = useNavigate();
    const { materia } = useParams();
    const [questoes, setQuestoes] = useState([]);
    const [idModulo, setIdModulo] = useState(null);
    const [indice, setIndice] = useState(0);
    const [respostas, setRespostas] = useState(new Map());
    const [resultado, setResultado] = useState(null);
    const [erro, setErro] = useState(null);
    const [enviando, setEnviando] = useState(false);

    const iniciar = useCallback(async () => {
        try {
            setErro(null);
            setResultado(null);
            setIndice(0);
            setRespostas(new Map());
            const modulosRes = await axios.get("/api/modulos", { headers: headers() });
            const modulo = modulosRes.data.find(
                (item) => item.nome === decodeURIComponent(materia)
            );
            if (!modulo) {
                throw new Error("Matéria não encontrada");
            }
            setIdModulo(modulo.id_modulo_ensino);
            const response = await axios.post("/api/avaliacoes/iniciar", {
                id_modulo_ensino: modulo.id_modulo_ensino
            }, { headers: headers() });
            const questoes = response.data.questoes || [];
            if (questoes.length === 0) {
                throw new Error("Nenhuma questão disponível para esta matéria");
            }
            setQuestoes(questoes);
        } catch (error) {
            console.error("Erro ao iniciar prova", error);
            setErro(
                error.response?.data?.erro
                || error.message
                || "Erro ao iniciar prova. Tente novamente."
            );
        }
    }, [materia]);

    useEffect(() => {
        iniciar();
    }, [iniciar]);

    const selecionar = (idAtividade, idResposta) => {
        setRespostas((prev) => {
            const next = new Map(prev);
            next.set(idAtividade, idResposta);
            return next;
        });
    };

    const finalizar = async () => {
        if (enviando) {
            return;
        }
        setEnviando(true);
        setErro(null);
        try {
            const response = await axios.post("/api/avaliacoes/finalizar", {
                id_modulo_ensino: idModulo,
                respostas: [...respostas.entries()].map(([id_atividade, id_resposta]) => ({
                    id_atividade,
                    id_resposta
                }))
            }, { headers: headers() });
            setResultado(response.data);
        } catch (error) {
            console.error("Erro ao finalizar prova", error);
            setErro(
                error.response?.data?.erro
                || "Erro ao finalizar prova. Tente novamente."
            );
        } finally {
            setEnviando(false);
        }
    };

    const proxima = () => {
        if (indice + 1 < questoes.length) {
            setIndice(indice + 1);
        } else {
            finalizar();
        }
    };

    if (erro) {
        return (
            <div className={Style.containerProva}>
                <button className={Style.btnVoltar} onClick={() => navigate(-1)}>
                    <i className="fa-solid fa-arrow-left"></i>
                    <p>Voltar</p>
                </button>
                <p>{erro}</p>
                <button
                    className={Style.btnConfirmar}
                    disabled={enviando}
                    onClick={questoes.length > 0 ? finalizar : iniciar}
                >
                    <p>{enviando ? "Enviando…" : "Tentar novamente"}</p>
                </button>
            </div>
        );
    }

    if (resultado) {
        const conquistas = resultado.conquistas || [];
        return (
            <div className={Style.containerProva}>
                <button className={Style.btnVoltar} onClick={() => navigate(-1)}>
                    <i className="fa-solid fa-arrow-left"></i>
                    <p>Voltar</p>
                </button>
                <div className={Style.banner}>
                    <h1>Nível {resultado.nivel?.nome}</h1>
                </div>
                <div className={Style.containerResponder}>
                    <h1>
                        Acertos {resultado.acertos}/{resultado.total} ({resultado.percentual}%)
                    </h1>
                    {conquistas.length > 0 && (
                        <div>
                            <h1>Conquistas</h1>
                            {conquistas.map((conquista, index) => (
                                <p key={index}>
                                    {typeof conquista === "string"
                                        ? conquista
                                        : conquista.nome_conquista || conquista.nome}
                                </p>
                            ))}
                        </div>
                    )}
                    <button
                        className={Style.btnConfirmar}
                        onClick={() => navigate(`/aluno/${materia}`)}
                    >
                        <p>Ver trilha</p>
                    </button>
                </div>
            </div>
        );
    }

    const questao = questoes[indice];
    const alternativas = [...(questao?.alternativas || [])]
        .sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0));
    const selecionada = questao ? respostas.get(questao.id_atividade) : undefined;
    const total = questoes.length;

    return (
        <div className={Style.containerProva}>
            <button className={Style.btnVoltar} onClick={() => navigate(-1)}>
                <i className="fa-solid fa-arrow-left"></i>
                <p>Voltar</p>
            </button>
            <div className={Style.banner}>
                <h1>{decodeURIComponent(materia)}</h1>
            </div>
            <h1 className={Style.qtdPerguntas}>
                Pergunta {total > 0 ? indice + 1 : 0} de {total}
            </h1>
            <div className={Style.barraProgresso}>
                <div
                    className={Style.progressoAtual}
                    style={{
                        width: `${total > 0 ? (indice + 1) / total * 100 : 0}%`,
                        background: "linear-gradient(135deg, #006bed, #0099fa)"
                    }}
                />
            </div>
            <div className={Style.containerResponder}>
                <h1>{questao?.pergunta}</h1>
                <div className={Style.divRespostas}>
                    {alternativas.map((alternativa, index) => (
                        <button type="button" key={alternativa.id_resposta}
                            className={`
                                ${Style.resposta}
                                ${selecionada === alternativa.id_resposta ? Style.respostaAtiva : ""}
                            `}
                            onClick={() => selecionar(questao.id_atividade, alternativa.id_resposta)}
                        >
                            <p>{String.fromCharCode(65 + index)}</p>
                            <h1>{alternativa.resposta}</h1>
                        </button>
                    ))}
                </div>
                <button
                    disabled={selecionada === undefined || enviando}
                    className={Style.btnConfirmar}
                    onClick={proxima}
                >
                    <p>{enviando ? "Enviando…" : (indice + 1 === total ? "Finalizar prova" : "Próxima")}</p>
                </button>
            </div>
        </div>
    );
}
