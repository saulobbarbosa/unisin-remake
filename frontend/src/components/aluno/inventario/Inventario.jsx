import React, { useState, useEffect } from "react";
import axios from "axios";

import Style from "./inventario.module.css";

export default function TelaInventario() {
    // Menu Automático
    const [menuOpcoes, setMenuOpcoes] = useState("bordas");
    const opcoesMenu = [
        { id: "bordas", titulo: "Bordas" },
        { id: "backgrounds", titulo: "Backgrounds" },
        { id: "avatares", titulo: "Avatares" },
        { id: "titulos", titulo: "Títulos" },
    ];

    const [dadosUser, setDadosUser] = useState(null);
    const [itens, setItens] = useState([]);

    const carregarDadosUser = async () => {
        try {
            const headers = {
                Authorization: `Bearer ${localStorage.getItem("token")}`
            };
            const [responseUser, responseAparencia] = await Promise.all([
                axios.get("/api/usuarios/me", { headers }),
                axios.get("/api/loja/aparencia", { headers })
            ]);
            setDadosUser({
                ...responseUser.data,
                ...responseAparencia.data
            });
        } catch (error) {
            console.error("Erro ao carregar moedas do usuário", error);
        }
    }

    const carregarItens = async () => {
        try {
            const response = await axios.get("/api/loja/inventario", {
                headers: {
                    Authorization: `Bearer ${localStorage.getItem("token")}`
                }
            });
            setItens(response.data);
        } catch (error) {
            console.error("Erro ao carregar os Dados do inventario: ", error);
        }
    }

    const equiparItem = async (idItem) => {
        try {
            await axios.post(`/api/loja/equipar/${idItem}`, {}, {
                headers: {
                    Authorization: `Bearer ${localStorage.getItem("token")}`
                }
            });
            await Promise.all([
                carregarDadosUser(),
                carregarItens()
            ]);
            window.dispatchEvent(new Event("atualizaHeader"));
        } catch (error) {
            console.error("Erro ao Equipar Item: ", error);
        }
    }

    const categoriaDados = {
        bordas: "borda",
        backgrounds: "fundo",
        avatares: "avatar",
        titulos: "titulo",
    };
    const itensExibidos = itens.filter(
        item => item.categoria === categoriaDados[menuOpcoes]
    );

    useEffect(() => {
        carregarDadosUser();
        carregarItens();
    }, []);

    return (
        <div className={Style.containerInventario}>
            <div className={Style.tituloInventario}>
                <i className="fa-solid fa-suitcase-rolling"></i>
                <h1>Inventário</h1>
            </div>
            <div className={Style.divInventarioPreview}>
                <div className={Style.divPreview}>
                    <div className={Style.preview}
                        style={{ background: dadosUser?.fundo?.valor || "#0f172a" }}
                    >
                        <img src={dadosUser?.avatar?.valor || "/imgs/avatar-default.webp"} alt="Avatar"
                            style={{ border: `0.3rem solid ${dadosUser?.borda?.valor || "#000"}` }}
                        />
                        <h1>{dadosUser?.titulo?.nome}</h1>
                    </div>
                    <div className={Style.divEquipadosTexto}>
                        <div className={Style.textoEquipado}>
                            <p>Avatar</p>
                            <p>Borda</p>
                            <p>Fundo</p>
                            <p>Título</p>
                        </div>
                        <div className={Style.textoEquipado}
                            style={{ textAlign: "center", maxWidth: "60%" }}
                        >
                            <p>{dadosUser?.avatar?.nome || "---"}</p>
                            <p>{dadosUser?.borda?.nome || "---"}</p>
                            <p>{dadosUser?.fundo?.nome || "---"}</p>
                            <p>{dadosUser?.titulo?.nome || "---"}</p>
                        </div>
                    </div>
                </div>
                <div className={Style.divInventario}>
                    {/* Menu de Navegação do Inventário */}
                    <div className={Style.divMenuLoja}>
                        {opcoesMenu.map((opcao) => (
                            <div key={opcao.id}
                                className={`
                                    ${Style.opcaoMenu} 
                                    ${menuOpcoes === opcao.id ? Style.opcaoMenuAtiva : ""}
                                `}
                                onClick={() => { setMenuOpcoes(opcao.id) }}
                            >
                                <h1>{opcao.titulo}</h1>
                            </div>
                        ))}
                    </div>
                    {/* Exibição dos Itens/Produtos */}
                    <div className={Style.divExibirItens}>
                        {itensExibidos.map((item) => {
                            const isEquipado = item.equipado;
                            return (
                                <div className={Style.cardItem} key={item.id_item_loja}>
                                    <div className={Style.previewItem}
                                        style={
                                            menuOpcoes !== "backgrounds" ? {
                                                background:
                                                    "linear-gradient(to bottom right, #0f172a, #1e293b)"
                                            } : { background: item.valor }
                                        }
                                    >
                                        {menuOpcoes === "bordas" && (
                                            <div className={Style.previewAvatar}>
                                                <img src={dadosUser?.avatar?.valor || "/imgs/avatar-default.webp"}
                                                    alt="Avatar"
                                                    style={{ border: `0.3rem solid ${item.valor}` }}
                                                />
                                            </div>
                                        )}
                                        {menuOpcoes === "avatares" && (
                                            <div className={Style.previewAvatar}>
                                                <img src={item.valor} alt="Avatar"
                                                    style={{
                                                        border: `0.3rem solid 
                                                        ${dadosUser?.borda?.valor || "#000"}`
                                                    }}
                                                />
                                            </div>
                                        )}
                                        {menuOpcoes === "titulos" && (
                                            <div className={Style.previewTitulo}>
                                                <h1>{item.nome}</h1>
                                            </div>
                                        )}
                                    </div>
                                    <div className={Style.divNomeBotao}>
                                        {/* Nome do Item */}
                                        <h1>{item.nome}</h1>
                                        {/* Botão de ação do Item */}
                                        <div className={`${Style.btnAcao}
                                            ${isEquipado ?
                                                Style.btnEquipado : Style.btnEquipar
                                            }`}
                                            onClick={() => {
                                                if (!isEquipado) {
                                                    equiparItem(item?.id_item_loja);
                                                }
                                            }}
                                        >
                                            {isEquipado ? (
                                                <i className="fa-solid fa-check"></i>
                                            ) : null}
                                            <p>
                                                {isEquipado ? (
                                                    "Equipado"
                                                ) : "Equipar"}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
}