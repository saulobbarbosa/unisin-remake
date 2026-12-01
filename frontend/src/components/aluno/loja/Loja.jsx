import React, { useState, useEffect } from "react";
import axios from "axios";
import Swal from "sweetalert2";

import Style from "./loja.module.css";

export default function TelaLoja() {
    // Menu Automático
    const [menuOpcoes, setMenuOpcoes] = useState("bordas");
    const opcoesMenu = [
        { id: "bordas", titulo: "Bordas" },
        { id: "backgrounds", titulo: "Backgrounds" },
        { id: "avatares", titulo: "Avatares" },
        { id: "titulos", titulo: "Títulos" },
    ];

    const [dadosLoja, setDadosLoja] = useState([]);
    const [itensInventario, setItensInventario] = useState([]);
    const [dadosUser, setDadosUser] = useState(null);

    const carregarDadosLoja = async () => {
        try {
            const response = await axios.get("/api/loja/itens", {
                headers: {
                    Authorization: `Bearer ${localStorage.getItem("token")}`
                }
            });
            setDadosLoja(response.data);
        } catch (error) {
            console.error("Erro ao carregar os Dados da loja", error);
        }
    }

    const carregarInventario = async () => {
        try {
            const response = await axios.get("/api/loja/inventario", {
                headers: {
                    Authorization: `Bearer ${localStorage.getItem("token")}`
                }
            });

            setItensInventario(response.data);
        } catch (error) {
            console.error("Erro ao carregar o inventário: ", error);
        }
    }

    const itemAdquirido = (idItem) => {
        return itensInventario.some(
            item => item.id_item_loja === idItem
        );
    };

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

    const categoriaDados = {
        bordas: "borda",
        backgrounds: "fundo",
        avatares: "avatar",
        titulos: "titulo",
    };
    const itensExibidos = dadosLoja.filter(
        item => item.categoria === categoriaDados[menuOpcoes]
    );

    useEffect(() => {
        carregarDadosLoja();
        carregarInventario();
        carregarDadosUser();
    }, []);

    // Função para verificar se tem como comprar
    const verificarCompra = (moedasUser, valorItem) => {
        if (moedasUser == null) return "block";

        return Number(moedasUser) >= Number(valorItem)
            ? "comprar"
            : "block";
    };

    const alertComprar = (nome, idItem) => {
        Swal.fire({
            title: `Comprar ${nome}?`,
            icon: "question",
            showCancelButton: true,
            confirmButtonText: "Sim, Comprar!",
            cancelButtonColor: "#d33",
            confirmButtonColor: "#012663"
        }).then((result) => {
            if (result.isConfirmed) {
                comprarItem(idItem);
            }
        });
    }

    const comprarItem = async (idItem) => {
        try {
            const response = await axios.post(`/api/loja/comprar/${idItem}`, {}, {
                headers: {
                    Authorization: `Bearer ${localStorage.getItem("token")}`
                }
            });
            // Atualiza as moedas do usuário
            setDadosUser(prev => ({
                ...prev,
                moedas: response.data.moedas
            }));
            // Atualiza os itens da loja
            await Promise.all([
                carregarInventario(),
                carregarDadosLoja()
            ]);
            // Atualiza o Header do Aluno
            window.dispatchEvent(new Event("atualizaHeader"));
        } catch (error) {
            console.error("Erro ao Comprar Item: ", error);
        }
    }

    return (
        <div className={Style.containerLoja}>
            {/* Header Loja */}
            <div className={Style.headerLoja}>
                <div className={Style.parteDireitaHeader}>
                    <div className={Style.tituloLoja}>
                        <i className="fa-solid fa-bag-shopping"></i>
                        <h1>Loja</h1>
                    </div>
                    <p>Personalize seu perfil com itens exclusivos.</p>
                </div>
                <div className={Style.parteEsquerdaHeader}>
                    <img src={require('../../../imgs/moeda.png')} alt="Icon de Moeda" />
                    <p>{dadosUser?.moedas}</p>
                </div>
            </div>
            {/* Menu de Navegação da Loja */}
            <div className={Style.divMenuLoja}>
                {opcoesMenu.map((opcao) => (
                    <div key={opcao.id}
                        className={`${Style.opcaoMenu} ${menuOpcoes === opcao.id ? Style.opcaoMenuAtiva : ""}`}
                        onClick={() => { setMenuOpcoes(opcao.id) }}
                    >
                        <h1>{opcao.titulo}</h1>
                    </div>
                ))}
            </div>
            {/* Exibição dos Itens/Produtos */}
            <div className={Style.divExibirItens}>
                {itensExibidos.map((item) => (
                    <div className={Style.cardItem} key={item.id_item_loja}>
                        <div className={Style.previewItem}
                            style={
                                menuOpcoes !== "backgrounds" ? {
                                    background: "linear-gradient(to bottom right, #0f172a, #1e293b)"
                                } : { background: item.valor }
                            }
                        >
                            {menuOpcoes === "bordas" && (
                                <div className={Style.previewAvatar}>
                                    <img src={dadosUser?.avatar?.valor || "/imgs/avatar-default.webp"}
                                        alt="Avatar" style={{ border: `0.3rem solid ${item.valor}` }}
                                    />
                                </div>
                            )}
                            {menuOpcoes === "avatares" && (
                                <div className={Style.previewAvatar}>
                                    <img src={item.valor} alt="Avatar"
                                        style={{ border: `0.3rem solid ${dadosUser?.borda?.valor || "#000"}` }}
                                    />
                                </div>
                            )}
                            {menuOpcoes === "titulos" && (
                                <div className={Style.previewTitulo}>
                                    <h1>{item.valor}</h1>
                                </div>
                            )}
                        </div>
                        {/* Nome do Item */}
                        <h1>{item.nome}</h1>
                        <div className={Style.divValorAcao}>
                            {/* Valor do Item */}
                            <div className={Style.valorItem}>
                                <img src={require('../../../imgs/moeda.png')} alt="Icon de Moeda" />
                                <p>{item.preco}</p>
                            </div>
                            {/* Botão de ação do Item */}
                            {itemAdquirido(item.id_item_loja) ? (
                                <div className={`${Style.btnAcao} ${Style.btnAcaoAdquirido}`}>
                                    <i className="fa-solid fa-check"></i>
                                    <p>Adquirido</p>
                                </div>
                            ) : item?.ativo ? (
                                <div className={`${Style.btnAcao}
                                        ${verificarCompra(dadosUser?.moedas, item.preco) === "block" ?
                                        Style.btnAcaoBlock : Style.btnAcaoComprar
                                    }
                                    `}
                                    onClick={() => {
                                        if (verificarCompra(dadosUser?.moedas, item.preco) === "comprar") {
                                            alertComprar(item?.nome, item.id_item_loja);
                                        }
                                    }}
                                >
                                    {verificarCompra(dadosUser?.moedas, item.preco) === "block" ? (
                                        <i className="fa-solid fa-lock"></i>
                                    ) : null}
                                    <p>Comprar</p>
                                </div>
                            ) : (
                                <div className={`${Style.btnAcao} ${Style.btnAcaoBlock}`}>
                                    <i className="fa-solid fa-lock"></i>
                                    <p>Indisponível</p>
                                </div>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}