import React, { useState, useEffect } from "react";
import axios from "axios";

import Style from "./professor.module.css";

const headers = () => ({
    Authorization: `Bearer ${localStorage.getItem("token")}`
});

const formularioVazio = {
    pergunta: "",
    opcoes: ["", "", "", ""],
    opcaoCorreta: 0,
    id_nivel_ensino: "",
    id_modulo_ensino: ""
};

export default function TelaEscola() {
    const [atividades, setAtividades] = useState([]);
    const [niveis, setNiveis] = useState([]);
    const [modulos, setModulos] = useState([]);
    const [modalAberto, setModalAberto] = useState(false);
    const [atividadeEditando, setAtividadeEditando] = useState(null);
    const [formulario, setFormulario] = useState(formularioVazio);

    const carregarAtividades = async () => {
        try {
            const idProfessor = localStorage.getItem("id");
            const response = await axios.get(
                `/api/atividades?id_professor=${idProfessor}`,
                { headers: headers() }
            );
            setAtividades(response.data);
        } catch (error) {
            console.error("Erro ao carregar atividades:", error);
        }
    };

    useEffect(() => {
        carregarAtividades();
        const carregarSelects = async () => {
            try {
                const [niveisRes, modulosRes] = await Promise.all([
                    axios.get("/api/niveis", { headers: headers() }),
                    axios.get("/api/modulos", { headers: headers() })
                ]);
                setNiveis(niveisRes.data);
                setModulos(modulosRes.data);
            } catch (error) {
                console.error("Erro ao carregar níveis e módulos:", error);
            }
        };
        carregarSelects();
    }, []);

    const abrirNovo = () => {
        setAtividadeEditando(null);
        setFormulario(formularioVazio);
        setModalAberto(true);
    };

    const abrirEditar = (atividade) => {
        const alternativas = atividade.alternativas || [];
        const opcoes = ["", "", "", ""].map((_, i) => alternativas[i]?.resposta || "");
        const correta = alternativas.findIndex((alt) => alt.validade);
        setAtividadeEditando(atividade.id_atividade ?? atividade.id);
        setFormulario({
            pergunta: atividade.pergunta || "",
            opcoes,
            opcaoCorreta: correta >= 0 ? correta : 0,
            id_nivel_ensino: atividade.id_nivel_ensino ?? "",
            id_modulo_ensino: atividade.id_modulo_ensino ?? ""
        });
        setModalAberto(true);
    };

    const salvar = async (e) => {
        e.preventDefault();
        const dados = {
            pergunta: formulario.pergunta,
            tipo: "multipla_escolha",
            id_nivel_ensino: Number(formulario.id_nivel_ensino),
            id_modulo_ensino: formulario.id_modulo_ensino
                ? Number(formulario.id_modulo_ensino)
                : null,
            alternativas: formulario.opcoes.map((resposta, i) => ({
                resposta,
                validade: i === formulario.opcaoCorreta
            }))
        };
        try {
            if (atividadeEditando !== null) {
                await axios.put(`/api/atividades/${atividadeEditando}`, dados, {
                    headers: headers()
                });
            } else {
                await axios.post("/api/atividades", dados, { headers: headers() });
            }
            await carregarAtividades();
        } catch (error) {
            console.error("Erro ao salvar atividade:", error);
            alert(error.response?.data?.erro || "Erro ao salvar atividade.");
            return;
        }
        setFormulario(formularioVazio);
        setAtividadeEditando(null);
        setModalAberto(false);
    };

    const remover = async (id) => {
        try {
            await axios.delete(`/api/atividades/${id}`, { headers: headers() });
            setAtividades((prev) =>
                prev.filter((a) => (a.id_atividade ?? a.id) !== id)
            );
        } catch (error) {
            console.error("Erro ao remover atividade:", error);
            alert(error.response?.data?.erro || "Erro ao remover atividade.");
        }
    };

    return (
        <div className={Style.containerProfessor}>

            <div className={Style.divTitulo}>
                <div>
                    <div className={Style.divIconAtividade}>
                        <i className="fa-solid fa-clipboard-list"></i>
                        <h1>Atividades</h1>
                    </div>
                    <p className={Style.paragrafoTitulo}>
                        Acompanhe as entregas dos alunos.
                    </p>
                </div>
                <button className={Style.btnCadastrar} onClick={abrirNovo}>
                    <p>+ Nova Atividade</p>
                </button>
            </div>

            {modalAberto && (
                <div className={Style.overlayModal} onClick={() => setModalAberto(false)}>
                    <div className={Style.modalAtividade} onClick={(e) => e.stopPropagation()}>
                        <div className={Style.tituloFormulario}>
                            <div className={Style.divIconAtividade}>
                                <i className="fa-solid fa-plus"></i>
                                <h1>{atividadeEditando !== null ? "Editar atividade" : "Nova atividade"}</h1>
                            </div>
                            <button
                                className={Style.btnFecharModal}
                                onClick={() => setModalAberto(false)}
                                type="button"
                            >
                                <i className="fa-solid fa-xmark"></i>
                            </button>
                        </div>
                        <form className={Style.formNovaAtividade} onSubmit={salvar}>
                            <div className={Style.campoFormulario}>
                                <label>Pergunta</label>
                                <input
                                    className={Style.inputTexto}
                                    type="text" placeholder="Quanto é X / Y?"
                                    required
                                    value={formulario.pergunta}
                                    onChange={(e) => setFormulario({ ...formulario, pergunta: e.target.value })}
                                />
                            </div>
                            <div className={Style.campoFormulario}>
                                <label>Nível de ensino</label>
                                <select
                                    className={Style.inputTexto}
                                    value={formulario.id_nivel_ensino}
                                    onChange={(e) => setFormulario({ ...formulario, id_nivel_ensino: e.target.value })}
                                    required
                                >
                                    <option value="">Selecione o nível</option>
                                    {niveis.map((nivel) => (
                                        <option key={nivel.id_nivel_ensino} value={nivel.id_nivel_ensino}>
                                            {nivel.nome}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className={Style.campoFormulario}>
                                <label>Módulo de ensino</label>
                                <select
                                    className={Style.inputTexto}
                                    value={formulario.id_modulo_ensino}
                                    onChange={(e) => setFormulario({ ...formulario, id_modulo_ensino: e.target.value })}
                                >
                                    <option value="">Selecione o módulo</option>
                                    {modulos.map((modulo) => (
                                        <option key={modulo.id_modulo_ensino} value={modulo.id_modulo_ensino}>
                                            {modulo.nome}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className={Style.campoFormulario}>
                                <label>Alternativas</label>
                                <span className={Style.infoAlternativas}>
                                    Selecione a alternativa correta.
                                </span>
                                <div className={Style.inputsOpcoes}>
                                    {formulario.opcoes.map((opcao, index) => (
                                        <div className={Style.opcaoInput} key={index}>
                                            <input
                                                className={Style.inputRadio} required
                                                type="radio" name="opcaoCorreta" value={index}
                                                checked={formulario.opcaoCorreta === index}
                                                onChange={() => setFormulario({ ...formulario, opcaoCorreta: index })}
                                            />
                                            <input
                                                className={Style.inputTexto}
                                                type="text" placeholder={`Opção ${index + 1}`}
                                                required
                                                value={opcao}
                                                onChange={(e) => {
                                                    const opcoes = [...formulario.opcoes];
                                                    opcoes[index] = e.target.value;
                                                    setFormulario({ ...formulario, opcoes });
                                                }}
                                            />
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <button className={Style.btnEnviarAtividade} type="submit">
                                {atividadeEditando !== null ? "Salvar alterações" : "Cadastrar atividade"}
                            </button>
                        </form>
                    </div>
                </div>
            )}
            <div className={Style.listaAtividades}>
                {atividades.map((atividade) => (
                    <div className={Style.cardAtividade} key={atividade.id_atividade ?? atividade.id}>
                        <div className={Style.infoAtividade}>
                            <h1>{atividade.pergunta}</h1>
                            <p>{atividade.total_respostas ?? 0} alunos responderam</p>
                        </div>
                        <div className={Style.mostrarOpcoes}>
                            <p>Opções:</p>
                            <div className={Style.opcoes}>
                                {(atividade.alternativas || []).map((item, index) => (
                                    <p key={item.id_resposta ?? index}>
                                        {String.fromCharCode(65 + index)}{") "}{item.resposta}
                                    </p>
                                ))}
                            </div>
                        </div>
                        <div className={Style.acoesAtividade}>
                            <button className={Style.btnEditar} onClick={() => abrirEditar(atividade)}>
                                <i className="fa-solid fa-pen"></i>
                                Editar
                            </button>
                            <button
                                className={Style.btnRemover}
                                onClick={() => remover(atividade.id_atividade ?? atividade.id)}
                            >
                                <i className="fa-regular fa-trash-can"></i>
                                Remover
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
