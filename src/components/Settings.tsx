import React, { useState, FormEvent, ChangeEvent } from 'react';
import { AppConfig, StockItem, Order } from '../types';
import { Save, Download, Upload, Trash2, Check, HelpCircle, Key, Award, RefreshCw } from 'lucide-react';

interface SettingsProps {
  config: AppConfig;
  onUpdateConfig: (newConfig: AppConfig) => void;
  orders: Order[];
  stock: StockItem[];
  onImportData: (importObj: { orders: Order[]; stock: StockItem[]; config: AppConfig }) => void;
  onResetData: () => void;
}

export default function Settings({ 
  config, 
  onUpdateConfig, 
  orders, 
  stock, 
  onImportData, 
  onResetData 
}: SettingsProps) {
  const [pixKey, setPixKey] = useState(config.pixKey);
  const [businessName, setBusinessName] = useState(config.businessName);
  const [saved, setSaved] = useState(false);
  const [fileError, setFileError] = useState('');

  const handleSaveConfig = (e: FormEvent) => {
    e.preventDefault();
    onUpdateConfig({
      pixKey,
      businessName
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  // Export database backup as JSON
  const handleExportBackup = () => {
    const backupObj = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      config,
      stock,
      orders
    };

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupObj, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `torcidas_backups_${new Date().toISOString().substring(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Import database backup from JSON file
  const handleImportBackup = (e: ChangeEvent<HTMLInputElement>) => {
    setFileError('');
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const jsonStr = event.target?.result as string;
        const parsed = JSON.parse(jsonStr);

        // Simple validation checks
        if (!parsed.config || !parsed.stock || !parsed.orders) {
          setFileError('Arquivo inválido! Certifique-se de carregar um JSON exportado por este aplicativo.');
          return;
        }

        onImportData({
          config: parsed.config,
          stock: parsed.stock,
          orders: parsed.orders
        });

        alert('Backup importado com absoluto sucesso! 🎉');
        // Reset file input target values
        e.target.value = '';
      } catch (err) {
        setFileError('Falha ao processar JSON. Arquivo corrompido ou com formato inadequado.');
      }
    };
    reader.readAsText(file);
  };

  const handleResetConfirm = () => {
    if (confirm('ATENÇÃO: Você deseja apagar TODOS os dados de vendas e estoque do aplicativo para reiniciá-lo? Isso não poderá ser desfeito.')) {
      onResetData();
      alert('Aplicativo reiniciado com sucesso!');
    }
  };

  return (
    <div className="space-y-6 text-slate-900">
      {/* Header title */}
      <div>
        <h1 className="text-2xl font-bold text-slate-850 tracking-tight">Configurações Gerais</h1>
        <p className="text-sm text-slate-450 mt-0.5">Defina sua chave de recebimento, altere dados do negócio e gerencie cópias de segurança.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Profile config Form */}
        <div className="bg-white rounded-xl p-5 shadow-xs border border-slate-200 lg:col-span-2 space-y-5">
          <h2 className="text-slate-800 font-bold text-base flex items-center gap-1.5">
            <Award className="w-5 h-5 text-orange-500" /> Informações de Recebimento e Negócio
          </h2>

          <form onSubmit={handleSaveConfig} className="space-y-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Nome do Negócio / Vendedor</label>
              <input
                id="settings-business-name-input"
                type="text"
                placeholder="Ex: Torcidas do Andrey"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-orange-500 font-semibold"
                required
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Chave Pix para Cobrança</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Key className="w-4 h-4" />
                </div>
                <input
                  id="settings-pix-key-input"
                  type="text"
                  placeholder="Seu e-mail, celular, ou chave aleatória"
                  value={pixKey}
                  onChange={(e) => setPixKey(e.target.value)}
                  className="w-full pl-9 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-orange-500 font-mono text-slate-800"
                  required
                />
              </div>
              <p className="text-[10px] text-slate-450 mt-1 leading-relaxed font-semibold">
                Essa chave será integrada de forma automática aos links rápidos de cobrança enviados para o WhatsApp dos devedores.
              </p>
            </div>

            <div className="pt-2 flex justify-between items-center">
              {saved && (
                <span className="text-emerald-600 font-bold text-xs flex items-center gap-1 animate-pulse">
                  <Check className="w-4 h-4" /> Alterações salvas!
                </span>
              )}
              <div className={saved ? '' : 'ml-auto'}>
                <button
                  id="settings-btn-save"
                  type="submit"
                  className="bg-orange-500 hover:bg-orange-600 text-white font-bold px-5 py-2 rounded-lg shadow-xs text-xs transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" /> Salvar Alterações
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* Database backup container */}
        <div className="bg-white rounded-xl p-5 shadow-xs border border-slate-200 flex flex-col justify-between space-y-4">
          <div>
            <h2 className="text-slate-800 font-bold text-base flex items-center gap-1.5 mb-2.5">
              <RefreshCw className="w-4 h-4 text-orange-500" /> Cópia de Segurança & Reset
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed font-medium mb-4">
              Seus dados de vendas e estoque são guardados localmente com total privacidade. Exporte arquivos regularmente para poder transferir aparelhos ou prevenir exclusões.
            </p>

            <div className="space-y-3">
              {/* Export backup button */}
              <button
                id="settings-btn-export"
                onClick={handleExportBackup}
                className="w-full flex items-center justify-center gap-1.5 bg-slate-900 hover:bg-black text-white font-bold text-xs py-2.5 px-4 rounded-lg shadow-xs transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Exportar Dados (.json)
              </button>

              {/* Import backup button layout wrapper */}
              <div className="relative">
                <input
                  type="file"
                  id="import-backup-file-picker"
                  accept=".json"
                  onChange={handleImportBackup}
                  className="absolute inset-0 opacity-0 w-full h-full cursor-pointer z-10"
                />
                <button
                  id="settings-btn-import-guide"
                  type="button"
                  className="w-full flex items-center justify-center gap-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs py-2.5 px-4 rounded-lg cursor-pointer transition"
                >
                  <Upload className="w-3.5 h-3.5 text-slate-500" /> Importar Backup (.json)
                </button>
              </div>

              {fileError && (
                <p className="text-[10px] text-red-650 font-bold bg-red-55 p-2 rounded leading-relaxed">
                  {fileError}
                </p>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100">
            <button
              id="settings-btn-reset"
              onClick={handleResetConfirm}
              className="w-full flex items-center justify-center gap-1.5 bg-red-50 hover:bg-red-500 hover:text-white border border-red-100 text-red-600 font-bold text-xs py-2.5 rounded-lg transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Zerar Todos os Dados
            </button>
          </div>
        </div>
      </div>

      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex gap-2.5 items-start mt-4">
        <HelpCircle className="w-4 h-4 text-orange-500 mt-0.5 shrink-0" />
        <div>
          <h4 className="text-xs font-bold text-slate-800">Perguntas Frequentes</h4>
          <p className="text-[11px] text-slate-500 mt-1 leading-relaxed font-medium">
            <strong>O aplicativo precisa de internet?</strong> Não! As ações de cadastro de pedidos, controle de estoque e lucro rodam localmente na memória interna. Apenas o direcionamento para o WhatsApp requer sinal ativo de internet.
          </p>
        </div>
      </div>
    </div>
  );
}
