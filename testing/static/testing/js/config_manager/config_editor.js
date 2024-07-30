class config_editor{


    constructor(text_area, mode){
        this.editor = CodeMirror.fromTextArea(text_area, {
            mode: mode,      // Select text highlighting
            lineNumbers: true, // Optionally, enable line numbers
            theme: 'dracula',  // Optionally, set the CodeMirror theme
            readOnly: true,
            // More configuration options can be added as needed
            });
        this.editor.setSize("100%","100%");
    }

    async lock_editor(){
        this.editor.setOption('readOnly', true);
    }

    async unlock_editor(){
        this.editor.setOption('readOnly', false);
    }

    async clear_editor(){
        this.editor.setValue("");
    }

    async set_editor(content){
        this.editor.setValue(content);
        this.editor.refresh();
    }

    /** Returns a javascript object from the yml in the text editor */
    async get_yaml_from_editor(){
        try{  
            let text = this.editor.getValue();
            if(text === ""){
                throw new Error("Test config empty");
            }      
            let conf = YAML.parse(text);
            return {
                status:"ok",
                config: conf
            }
        }catch(error){
            return {
                status: "error",
                msg: error
            }
        }
    
    }
    
    async get_json_from_editor(){
        try{
            let text = this.editor.getValue();
            let conf;
            if(text === ""){
                conf = {};
            }else{
                conf = JSON.parse(this.editor.getValue());            
            }
            return {
                status: "ok",
                config: conf
            }
        }catch(error){
             return {
                status: "error",
                msg:error
             }
        }
    }

    async get_text_from_editor(){
        return this.editor.getValue();
    }

    async set_message_in_editor(message){
        //this.clear_editor();
        this.editor.setValue(message);
        this.editor.refresh();
    }

    async refresh(){
        this.editor.refresh();
    }

}

export default config_editor;