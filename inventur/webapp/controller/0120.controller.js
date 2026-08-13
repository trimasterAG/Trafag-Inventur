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

    var sLgtyp, sLgpla, sIvnum, sIvpos, sMatnr, sMaktx, sCharg, sLgort, sXchpf, sHsdat, sVfdat, sPath;

    return App.extend("trim/inventur/controller.0120", {
        onInit: function () {
            App.prototype.onInit.apply(this, arguments);
            this.getRouter().getRoute("0120").attachPatternMatched(this._onObjectMatched, this);
        },

        _onObjectMatched: function (oEvent) {
            this.setScreenNumber("0120");

            this._showMessageAtStart();

            var oPosModel = this.getOwnerComponent().getModel("PosModel");
            var bIsUpdate = oPosModel.getProperty("/bIsCounted");
            
            this.getView().byId("inpMenge").setValueState("None");

            if (bIsUpdate) {
                var sMenge = oPosModel.getProperty("/Menge");
                this.getView().byId("inpMenge").setValue(sMenge);            
            } else {
                this.getView().byId("inpMenge").setValue("");
            }
            
            
            this._setFocus("inpMenge");
        },


        _setFocus: function (sId) {
            setTimeout(function(){
                this.getView().byId(sId).focus();
                this.getView().byId(sId).selectText(0,99);
            }.bind(this), sId, 200);
        },

        onEnter: function(){       
            this.getView().byId("inpMenge").fireSubmit();                    
        },

        onScan: function(oEvent){
            var oInput = oEvent.getSource(); 
            var sMenge = oInput.getValue();
            
            if (!sMenge || parseFloat(sMenge) < 0){
                oInput.setValueState("Error");
                return;
            }
            oInput.setValueState("None");

            this.getView().setBusy(true);

            let oPosModel = this.getOwnerComponent().getModel("PosModel");
            let oODataModel = this.getView().getModel(); 

            var oPayload = {
                Lgnum: oPosModel.getProperty("/Lgnum"),
                Ivnum: oPosModel.getProperty("/Ivnum"),
                Ivpos: oPosModel.getProperty("/Ivpos"),
                Matnr: oPosModel.getProperty("/Matnr"),
                Charg: oPosModel.getProperty("/Charg") || "",
                Lgort: oPosModel.getProperty("/Lgort") || "",
                Lgtyp: oPosModel.getProperty("/Lgtyp") || "",
                Lgpla: oPosModel.getProperty("/Lgpla") || "",
                Bestq: oPosModel.getProperty("/Bestq") || "",
                Sobkz: oPosModel.getProperty("/Sobkz") || "",
                Sonum: oPosModel.getProperty("/Sonum") || "",
                Menge: sMenge,
                Meins: oPosModel.getProperty("/Meins"),
                Update: oPosModel.getProperty("/bIsUpdate")
            };


            oODataModel.create("/CountPositionSet", oPayload, {
                success: function(oData, response) {
                    this.getView().setBusy(false);
                    
                    oPosModel.setProperty("/bIsCounted", true);

                    this.getView().getModel("appHeaderInfo").setProperty("/successMessage", "Zählung erfolgreich gespeichert");

                    window.history.go(-1);
                }.bind(this),
                
                error: function(oError) {
                    this.getView().setBusy(false);
                    oInput.setValue("");
                    this._setFocus(oInput.getId());
                    
                    try {
                        var oErrorObj = JSON.parse(oError.responseText);
                        this.playErrorSound();
                        MessageBox.error(oErrorObj.error.innererror.errordetails[0].message);
                    } catch (e) {
                        MessageBox.error("Fehler beim Speichern der Zählung.");
                    }
                }.bind(this)
            });

        },

        onChange: function(){
            var oModel = this.getView().getModel("PosModel");
            oModel.setProperty("/bIsCounted", false);
            oModel.setProperty("/bIsUpdate", true); 

            this._setFocus("inpMenge");
        },

        onDelete: function(){
            var oModel = this.getOwnerComponent().getModel("PosModel");
            var oData = oModel.getData();

            sap.m.MessageBox.confirm("Möchten Sie diese Zählung wirklich löschen?", {
                onClose: function(oAction) {
                    if (oAction === sap.m.MessageBox.Action.OK) {
                        this.getView().setBusy(true);

                        this._callFunctionImport("DeleteInventoryCount", {
                            Ivnum: oData.Ivnum || "",
                            Ivpos: oData.Ivpos || "",
                            Lgtyp: oData.Lgtyp || "",
                            Lgpla: oData.Lgpla || "",
                            Matnr: oData.Matnr || "",
                            Charg: oData.Charg || "",
                            Bestq: oData.Bestq || "",
                            Sobkz: oData.Sobkz || "",
                            Sonum: oData.Sonum || ""
                        })
                        .then(function() {
                            this.getView().setBusy(false);
                            
                            // Zurück zum Scan-Screen
                            this.getView().getModel("appHeaderInfo").setProperty("/successMessage", "Zählung erfolgreich gelöscht");
                            this.getRouter().navTo("0110", {
                                LGNUM: oData.Lgnum, LGTYP: oData.Lgtyp, LGPLA: oData.Lgpla, IVNUM: oData.Ivnum, IVPOS: oData.Ivpos
                            }, true);
                        }.bind(this))
                        .catch(function() {
                            this.getView().setBusy(false);
                        }.bind(this));
                    }
                }.bind(this)
            });
        },
     
    });
});
