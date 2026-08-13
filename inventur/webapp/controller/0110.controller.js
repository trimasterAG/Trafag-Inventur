sap.ui.define([
  'sap/ui/core/Fragment',
    "trim/inventur/controller/App.controller",
    "sap/ui/model/json/JSONModel",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
  "sap/m/MessageBox",
    "sap/m/MessageToast",
    "sap/ui/core/routing/History",
],
function (Fragment, App, JSONModel, Filter, FilterOperator, MessageBox, MessageToast, History) {
    "use strict";

    var sLgnum, sLgtyp, sLgpla, sIvnum, sIvpos;

    return App.extend("trim/inventur/controller.0110", {
        onInit: function () {
            App.prototype.onInit.apply(this, arguments);
            this.getRouter().getRoute("0110").attachPatternMatched(this._onObjectMatched, this);
        },

        _onObjectMatched: function (oEvent) {
            this.setScreenNumber("0110");

            this._showMessageAtStart();

            sLgnum = oEvent.getParameters().arguments.LGNUM;
            sLgtyp = oEvent.getParameters().arguments.LGTYP;
            sLgpla = oEvent.getParameters().arguments.LGPLA;
            sIvnum = oEvent.getParameters().arguments.IVNUM;
            sIvpos = oEvent.getParameters().arguments.IVPOS;

            let oPosModel = this.getOwnerComponent().getModel("PosModel");
            if (!oPosModel) {
                oPosModel = new JSONModel({
                    Lgnum: sLgnum,
                    Lgtyp: sLgtyp,
                    Lgpla: sLgpla,
                    Ivnum: sIvnum,
                    Ivpos: sIvpos,
                    Matnr: "", Maktx: "", Charg: "", Werks: "", Lgort: "",
                    Letyp: "", Xchpf: "", Sobkz: "", Sonum: "", Meins: "",
                    Bestq: "", Hsdat: "", Vfdat: "", Menge: "", 
                    Adhoc: "", Istat: "",
                    bIsCounted : false,
                    bConfirmMode: false,
                    bCancelMode: false,
                    bIsUpdate: false
                });

                this.getOwnerComponent().setModel(oPosModel, "PosModel");
            } else {
                oPosModel.setProperty("/Lgnum", sLgnum);
                oPosModel.setProperty("/Lgtyp", sLgtyp);
                oPosModel.setProperty("/Lgpla", sLgpla);
                oPosModel.setProperty("/Ivnum", sIvnum);
                oPosModel.setProperty("/Ivpos", sIvpos);
                oPosModel.setProperty("/bIsCounted", false);
            }

            var aFilters = [];
            if (sIvnum) {
                aFilters.push(new sap.ui.model.Filter("Ivnum", sap.ui.model.FilterOperator.EQ, sIvnum));
            }
            if (sLgtyp) {
                aFilters.push(new sap.ui.model.Filter("Lgtyp", sap.ui.model.FilterOperator.EQ, sLgtyp));
            }
            if (sLgpla) {
                aFilters.push(new sap.ui.model.Filter("Lgpla", sap.ui.model.FilterOperator.EQ, sLgpla));
            }

            var oTable = this.getView().byId("idCountedItemsTable");
            var oBinding = oTable.getBinding("items");  
            
            if (oBinding) {
                // Alte Events entfernen (damit sie nicht mehrfach ausgeführt werden)
                oBinding.detachDataReceived(this._onDataReceived, this);
                oBinding.detachDataRequested(this._onDataRequested, this);

                // Neue Events anhängen
                oBinding.attachDataRequested(this._onDataRequested, this);
                oBinding.attachDataReceived(this._onDataReceived, this);

                // Request starten
                oBinding.filter(aFilters); 
            } else {
                // Falls das Binding noch nicht existiert
                this.getView().setBusy(false); 
            }

            oPosModel.setProperty("/bConfirmMode", false);
            
            this.getView().byId("inpMatlabelCheck").setValueState("None");
            this.getView().byId("inpMatlabelCheck").setValue("");
            

        },

        _onDataRequested: function () {
            // Tabelle fängt an zu laden -> View auf Busy setzen
            this.getView().setBusy(true);
        },

        _onDataReceived: function (oEvent) {
            // Tabelle ist fertig mit Laden -> Busy ausschalten!
            this.getView().setBusy(false);
            
            // Jetzt den Fokus setzen
            this._setFocus("inpMatlabelCheck");
        },


        _setFocus: function (sId) {
            setTimeout(function(){
                var oInput = this.getView().byId(sId);
                if (oInput) {
                    oInput.focus();
                    
                    // Text nur markieren, wenn auch wirklich Text drin steht
                    if (oInput.getValue()) {
                        oInput.selectText(0, 99);
                    }
                }
            }.bind(this), 300); // <-- JETZT ist die 300 an der richtigen Stelle!
        },

        onEnter: function(){       
            this.getView().byId("inpMatlabelCheck").fireSubmit();                    
        },

        onScan: function(oEvent){
            var sScannedValue = oEvent.getSource().getValue();
            if (!sScannedValue){
                oEvent.getSource().setValueState("Error");
                return;
            }

            oEvent.getSource().setValueState("None");

            this.getView().setBusy(true);
            
            this._callFunctionImport("CheckBarcode", { 
                ScannedValue: sScannedValue,
                FieldName: oEvent.getSource().getName(),
                Adhoc: this.getOwnerComponent().getModel("PosModel").getProperty("/Adhoc"),
                Ivnum: sIvnum,
                Lgtyp: sLgtyp,
                Lgpla: sLgpla
                
            })
            .then(oData => {
                this.getView().setBusy(false);
                this.getOwnerComponent().getModel("PosModel").setProperty("/Matnr", oData.CheckBarcode.Matnr);
                this.getOwnerComponent().getModel("PosModel").setProperty("/Maktx", oData.CheckBarcode.Maktx);
                this.getOwnerComponent().getModel("PosModel").setProperty("/Charg", oData.CheckBarcode.Charg);
                this.getOwnerComponent().getModel("PosModel").setProperty("/Lgort", oData.CheckBarcode.Lgort);
                this.getOwnerComponent().getModel("PosModel").setProperty("/Xchpf", oData.CheckBarcode.Xchpf);
                this.getOwnerComponent().getModel("PosModel").setProperty("/Sobkz", oData.CheckBarcode.Sobkz);
                this.getOwnerComponent().getModel("PosModel").setProperty("/Sonum", oData.CheckBarcode.Sonum);
                this.getOwnerComponent().getModel("PosModel").setProperty("/Meins", oData.CheckBarcode.Meins);
                this.getOwnerComponent().getModel("PosModel").setProperty("/Werks", oData.CheckBarcode.Werks);
                this.getOwnerComponent().getModel("PosModel").setProperty("/Bestq", oData.CheckBarcode.Bestq);
                this.getOwnerComponent().getModel("PosModel").setProperty("/Istat", oData.CheckBarcode.Istat);

                let oDateFormat = sap.ui.core.format.DateFormat.getDateInstance({pattern: "dd.MM.yyyy"});
                let sFormattedHsdat = oDateFormat.format(oData.CheckBarcode.Hsdat);
                this.getOwnerComponent().getModel("PosModel").setProperty("/Hsdat", sFormattedHsdat);

                let sFormattedVfdat = oDateFormat.format(oData.CheckBarcode.Vfdat);
                this.getOwnerComponent().getModel("PosModel").setProperty("/Vfdat", sFormattedVfdat);

                var oTable = this.getView().byId("idCountedItemsTable");
                var aContexts = oTable.getBinding("items").getContexts(); // Holt alle aktuell geladenen Zeilen
                var aItems = aContexts.map(function(c) { return c.getObject(); }); // Alle Zeilen als Array holen

                // Suchwerte bereinigen
                var sMatnrScan = oData.CheckBarcode.Matnr ? String(oData.CheckBarcode.Matnr).replace(/^0+/, "") : "";
                var sSonumScan = oData.CheckBarcode.Sonum ? String(oData.CheckBarcode.Sonum).replace(/^0+/, "") : "";
                var sBestqScan = oData.CheckBarcode.Bestq || "";
                var sChargScan = oData.CheckBarcode.Charg || "";

                var oFoundRow = null;

                // Ungezählte Zeile suchen (Istat === 'N')
                oFoundRow = aItems.find(function(oRowData) {
                    var sMatnrRow = oRowData.Matnr ? String(oRowData.Matnr).replace(/^0+/, "") : "";
                    var sSonumRow = oRowData.Sonum ? String(oRowData.Sonum).replace(/^0+/, "") : "";
                    var sBestqRow = oRowData.Bestq || "";
                    var sChargRow = oRowData.Charg || "";
                    
                    return (sMatnrRow === sMatnrScan && sSonumRow === sSonumScan && sBestqRow === sBestqScan && sChargRow === sChargScan && oRowData.Istat === 'N');
                });

                // Bereits gezählte Zeile suchen (Istat !== 'N')
                if (!oFoundRow) {
                    oFoundRow = aItems.find(function(oRowData) {
                        var sMatnrRow = oRowData.Matnr ? String(oRowData.Matnr).replace(/^0+/, "") : "";
                        var sSonumRow = oRowData.Sonum ? String(oRowData.Sonum).replace(/^0+/, "") : "";
                        var sBestqRow = oRowData.Bestq || "";
                        var sChargRow = oRowData.Charg || "";
                        
                        return (sMatnrRow === sMatnrScan && sSonumRow === sSonumScan && sBestqRow === sBestqScan && sChargRow === sChargScan);
                    });
                }

                var oPosModel = this.getOwnerComponent().getModel("PosModel");

                if (oFoundRow) {
                    // Den originalen Backend-Status merken (z.B. 'N' oder 'Z')
                    oPosModel.setProperty("/Istat", oFoundRow.Istat);
                    
                    // Boolean-Wert für die View 0120 setzen
                    var bIsCounted = (oFoundRow.Istat !== 'N');
                    oPosModel.setProperty("/bIsCounted", bIsCounted);
                    oPosModel.setProperty("/bIsUpdate", bIsCounted); // Für den späteren Speicher-Aufruf
                    
                    // Menge nur füllen, wenn sie schon gezählt wurde
                    oPosModel.setProperty("/Menge", bIsCounted ? oFoundRow.Menge : "");
                    
                    // Die exakte Inventurposition (Ivpos) der gefundenen Zeile übernehmen!
                    oPosModel.setProperty("/Ivpos", oFoundRow.Ivpos);
                } else {
                    oPosModel.setProperty("/Istat", "N");
                    oPosModel.setProperty("/bIsCounted", false);
                    oPosModel.setProperty("/bIsUpdate", false);
                    oPosModel.setProperty("/Menge", "");
                }

                this.getRouter().navTo("0120", {LGNUM: sLgnum, LGTYP: sLgtyp, LGPLA: sLgpla, IVNUM: sIvnum, IVPOS: sIvpos, MATNR: oData.CheckBarcode.Matnr}, false);
            })
            .catch(() => {
                oEvent.getSource().setValue("");
                this._setFocus(oEvent.getSource().getId());
            });
        },

        onFinish: function(){
            this.getOwnerComponent().getModel("PosModel").setProperty("/bConfirmMode", true);
        },
        
        onFinishNo: function() {
            // Bricht ab und zeigt wieder den normalen Abschließen-Button
            this.getOwnerComponent().getModel("PosModel").setProperty("/bConfirmMode", false);
            
            // Fokus zurück aufs Scan-Feld, falls der User doch noch etwas scannen will
            this._setFocus("inpMatlabelCheck"); 
        },

        onFinishYes: function() {
            this.getOwnerComponent().getModel("PosModel").setProperty("/bConfirmMode", false);
            
            this.getView().setBusy(true);

            var oModel = this.getOwnerComponent().getModel("PosModel");
            var oData = oModel.getData();

            this._callFunctionImport("FinishInventory", {
                Ivnum: oData.Ivnum || "",
                Lgpla: oData.Lgpla || "",  
                Adhoc: oData.Adhoc || "",  
            }).then(function() {
                this.getView().setBusy(false);

                oModel.setProperty("/Ivnum", "");
                oModel.setProperty("/Lgpla", "");
                
                this.getView().getModel("appHeaderInfo").setProperty("/successMessage", "Inventur erfolgreich abgeschlossen!");
                this.getRouter().navTo("0100", {}, true);
            }.bind(this))
            .catch(function() {
                this.getView().setBusy(false);
            }.bind(this));
   
        },
        
        onNavBack: function () {
            this.getOwnerComponent().getModel("PosModel").setProperty("/bCancelMode", true);
        },

        onCancelNo: function () {
            // User klickt "Nein" -> Warnung ausblenden, zurück zum normalen Scan-Modus
            this.getOwnerComponent().getModel("PosModel").setProperty("/bCancelMode", false);
            this._setFocus("inpMatlabelCheck");
        },

        onCancelYes: function () {

            this.getOwnerComponent().getModel("PosModel").setProperty("/bCancelMode", false);
            this.getView().setBusy(true);

            var oModel = this.getOwnerComponent().getModel("PosModel");
            var oData = oModel.getData();

            var bIsAdhoc = oModel.getProperty("/Adhoc");

            if (bIsAdhoc) { 

                this.getView().setBusy(true);

                this._callFunctionImport("DeleteInventoryDoc", {
                    Ivnum: oData.Ivnum || "",
                    Ivpos: oData.Ivpos || "",
                    Lgtyp: oData.Lgtyp || "",
                    Lgpla: oData.Lgpla || ""
                })
                .then(function() {
                    this.getView().setBusy(false);
                    
                    this.getView().getModel("appHeaderInfo").setProperty("/successMessage", "Beleg wurde gelöscht.");
                    this._resetModelAndBack(oModel);
                }.bind(this))
                .catch(function() {
                    this.getView().setBusy(false);
                }.bind(this));

            } else {
                this._resetModelAndBack(oModel);
            }
        },

        _resetModelAndBack: function(oModel) {
            oModel.setProperty("/Ivnum", "");
            oModel.setProperty("/Lgnum", "");
            oModel.setProperty("/Lgtyp", "");
            oModel.setProperty("/Lgpla", "");
            oModel.setProperty("/Ivnum", "");
            oModel.setProperty("/Ivpos", "");
            oModel.setProperty("/Matnr", "");
            oModel.setProperty("/Maktx", "");
            oModel.setProperty("/Charg", "");
            oModel.setProperty("/Werks", "");
            oModel.setProperty("/Lgort", "");
            oModel.setProperty("/Letyp", "");
            oModel.setProperty("/Xchpf", "");
            oModel.setProperty("/Sobkz", "");
            oModel.setProperty("/Sonum", "");
            oModel.setProperty("/Meins", "");
            oModel.setProperty("/Hsdat", "");
            oModel.setProperty("/Vfdat", "");
            oModel.setProperty("/Menge", "");
            oModel.setProperty("/Istat", "");
            oModel.setProperty("/bIsCounted", false);
            oModel.setProperty("/bConfirmMode", false);
            oModel.setProperty("/bCancelMode", false);

            this._navigateBackTo0100();
        },

        // Kleine Hilfsmethode, um sauberes History-Routing zu machen
        _navigateBackTo0100: function() {
            var oHistory = sap.ui.core.routing.History.getInstance();
            var sPreviousHash = oHistory.getPreviousHash();

            if (sPreviousHash !== undefined) {
                window.history.go(-1);
            } else {
                this.getRouter().navTo("0100", {}, true /*no history*/);
            }
        }
    });
});