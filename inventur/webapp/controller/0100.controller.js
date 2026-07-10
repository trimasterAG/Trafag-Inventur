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

    return App.extend("trim.inventur.controller.0100", {
        onInit: function () {
            App.prototype.onInit.apply(this, arguments);
            this.getRouter().getRoute("0100").attachPatternMatched(this._onObjectMatched, this);
        },

        _onObjectMatched: function (oEvent) {
            this.setScreenNumber("0100");

            this._showMessageAtStart();

            let oPosModel = this.getOwnerComponent().getModel("PosModel");
            if (!oPosModel) {
                oPosModel = new JSONModel({
                    Lgnum: "",
                    Lgtyp: "",
                    Lgpla: "",
                    Ivnum: "",
                    Ivpos: "",
                    Matnr: "", Maktx: "", Charg: "", Werks: "", Lgort: "",
                    Letyp: "", Xchpf: "", Sobkz: "", Sonum: "", Meins: "",
                    Hsdat: "", Vfdat: "", Menge: "", 
                    Adhoc: "",
                    Istat: false,
                    aCountedItems: [],
                    bConfirmMode: false,
                    bCancelMode: false,
                    bShowBins: false
                });

                this.getOwnerComponent().setModel(oPosModel, "PosModel");
            }

             // Startup-Parameter vom Launchpad auslesen
            var oComponentData = this.getOwnerComponent().getComponentData();         
            //  Prüfe, ob Parameter übergeben wurden
            if (oComponentData && oComponentData.startupParameters && oComponentData.startupParameters.ADHOC) {
                var aAdhocParam = oComponentData.startupParameters.ADHOC;         
                // Wenn der Parameter "X" ist, setze den Wert im Modell
                if (aAdhocParam.length > 0 && aAdhocParam[0] === "X") {
                    oPosModel.setProperty("/Adhoc", "X");                 
                }
            }

            oPosModel.setProperty("/bConfirmMode", false);
            oPosModel.setProperty("/bShowBins", false);

            // Lagertypen-Tabelle aktualisieren
            var oLgtypTable = this.getView().byId("idLgtypTable");
            if (oLgtypTable && oLgtypTable.getBinding("items")) {
                oLgtypTable.getBinding("items").refresh();
            }

            // Lagerplatz-Tabelle aktualisieren
            var oLgplaTable = this.getView().byId("idLgplaTable");
            if (oLgplaTable && oLgplaTable.getBinding("items")) {
                oLgplaTable.getBinding("items").refresh();
            }

            this._setFocus("inpLgpla");
        },

        _setFocus: function (sId) {
            setTimeout(function(){
                this.getView().byId(sId).focus();
                this.getView().byId(sId).selectText(0,99);
            }.bind(this), sId, 200);
        },

        onEnter: function(){
            this.getView().byId("inpLgpla").fireSubmit();
        },

        onScan: function(oEvent){
            var sScannedValue = oEvent.getSource().getValue();
            if (!sScannedValue){
                oEvent.getSource().setValueState("Error");
                this._setFocus("inpLgpla");
                return;
            }

            oEvent.getSource().setValueState("None");

            this.getView().setBusy(true);

            var oModel = this.getOwnerComponent().getModel("PosModel");

            var bIsAdhoc = oModel.getProperty("/Adhoc");
            
            this._callFunctionImport("CheckBarcode", { 
                ScannedValue: sScannedValue,
                FieldName: oEvent.getSource().getName(),
                Adhoc: bIsAdhoc,
                Lgtyp: "",
                Lgpla: ""
 
            })
            .then(oData => {
                this.getView().setBusy(false);
                oEvent.getSource().setValue("");
                this.getOwnerComponent().getModel("PosModel").setProperty("/Lgnum", oData.CheckBarcode.Lgnum);
                this.getOwnerComponent().getModel("PosModel").setProperty("/Lgtyp", oData.CheckBarcode.Lgtyp);
                this.getOwnerComponent().getModel("PosModel").setProperty("/Lgpla", oData.CheckBarcode.Lgpla);
                this.getOwnerComponent().getModel("PosModel").setProperty("/Ivnum", oData.CheckBarcode.Ivnum);
                this.getOwnerComponent().getModel("PosModel").setProperty("/Ivpos", oData.CheckBarcode.Ivpos);
                this.getRouter().navTo("0110", {LGNUM: oData.CheckBarcode.Lgnum, LGTYP: oData.CheckBarcode.Lgtyp, LGPLA: oData.CheckBarcode.Lgpla, IVNUM: oData.CheckBarcode.Ivnum, IVPOS: oData.CheckBarcode.Ivpos}, false);
            })
            .catch(() => {
                oEvent.getSource().setValue("");
                this._setFocus(oEvent.getSource().getId());
            });
        },
        onLgtypSelect: function (oEvent) {
            var oSelectedItem = oEvent.getParameter("listItem");
            var oContext = oSelectedItem.getBindingContext();
            var sSelectedLgtyp = oContext.getProperty("Lgtyp");
            var sSelectedLtypt = oContext.getProperty("Ltypt");

            var oPosModel = this.getOwnerComponent().getModel("PosModel");
            
            // Merke den selektierten Lagertyp für die Überschrift der zweiten Tabelle
            oPosModel.setProperty("/SelectedLgtyp", sSelectedLgtyp);
            oPosModel.setProperty("/SelectedLtypt", sSelectedLtypt || "");
            
            // Schalter umlegen -> Tabelle 1 verschwindet, Tabelle 2 wird sichtbar
            oPosModel.setProperty("/bShowBins", true);

            // Jetzt die zweite Tabelle filtern (OData GET für die Plätze dieses Typs)
            var oTableLgpla = this.getView().byId("idLgplaTable");
            var oBinding = oTableLgpla.getBinding("items");
            
            var aFilters = [
                new sap.ui.model.Filter("Lgtyp", sap.ui.model.FilterOperator.EQ, sSelectedLgtyp)
            ];
            
            if (oBinding) {
                oBinding.filter(aFilters);
            }

            this._setFocus("inpLgpla");
        },
        onBackToLgtyp: function () {
            var oPosModel = this.getOwnerComponent().getModel("PosModel");
            
            // Schalter wieder zurücksetzen -> Tabelle 1 kommt wieder
            oPosModel.setProperty("/bShowBins", false);
            oPosModel.setProperty("/SelectedLgtyp", "");
            oPosModel.setProperty("/SelectedLtypt", "");

            this._setFocus("inpLgpla");
        }    
    });
});