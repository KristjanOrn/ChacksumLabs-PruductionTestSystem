$(document).ready(function(){
    $('#test-table').on('click','tr', async function() {
        var data = $(this).find('td:eq(0)').text(); // get data from second cell of clicked row;  
        let result = await get_test_info(data);
        update_sidebar(result);
        $('.ui.sidebar').sidebar('show');
    });

    $('#result-table').on('click', 'tr', async function() {
        var data = $(this).find('td:eq(0)').text(); // get data from second cell of clicked row;
        var result = $(this).find('td:eq(2)').text(); // get data from second cell of clicked row;
        console.log(data)  
        try{
            let entry = document.getElementById(data+'r').style.display;
            if(entry === 'none'){
                document.getElementById(data+'r').style.display = "table-row";
                if(result==="Failed"){
                    document.getElementById(data+'e').style.display = "table-row";
                }else{
                    document.getElementById(data+'e').style.display = "none";
                }
            }else{
                document.getElementById(data+'r').style.display = "none";
                document.getElementById(data+'e').style.display = "none";
            }
        }catch(error){
        }
    });
    $('.ui.accordion').accordion();

    async function get_test_info(test_id){
        return new Promise((resolve)=>{
            $.ajax({
                dataType: "json",
                url: "/testing/api/report/" + test_id,
                success: function(data) {   
                    resolve(data);
                }
            });
        });
    }

    async function update_sidebar(result){
        
        $("#device_id").text("Device ID: "+result['device_id'])
        $("#device_type").text(result['device_type']);
        $("#test_id").text("Test ID: "+result['test_id']);
        $("#test_date").text(result['test_date'].slice(0, -5));
        $("#conf_rev").text("Config rev: "+result['test_conf_rev']);
        if(result['result']){
            $("#result").text('Passed');
        }else{
            $("#result").text('Failed');
        }
        
        let test_table_html="";
        
        report = JSON.parse(result['report']);

        for(stage in report){
            new_line = write_result_taple_entry(stage, report[stage]);
            test_table_html += new_line;
        }
        $("#sidebar_result_table").html(test_table_html);
    }

    function write_result_taple_entry(stage_name, stage_result){
        let test_table_html ="";
        if(stage_name==="identify"){

            test_table_html = 
                "<tr class='positive'>"+
                    "<td colspan='2'>identify</td>"+
                    "<td colspan='2'></td>"+
                    "<td colspan='2'>Passed</td>"+
                "</tr>"+
                "<tr style='display:none;' id='"+stage_name+"r'>"+
                    "<td colspan='6'>"+
                        "<div class='ui bulleted list'>"+
                            "<div class='item'>First test: "+stage_result['first_test']+"</div>"+
                            "<div class='item'>Device ID: "+stage_result['id']+"</div>"+
                            "<div class='item'>Runtime: "+stage_result['runtime']+" ms</div>"+
                        "</div>"+
                    "</td>"+
                "</tr>";
            return test_table_html;
        }

        if(stage_result['result']==="Passed"){
            test_table_html = test_table_html + 
            "<tr class='positive'>";
        }else{
            test_table_html = test_table_html + 
            "<tr class='negative'>"
        }
        test_table_html += 
            "<td colspan='2'>"+stage_name+"</td>"+
            "<td colspan='2'>"+stage_result['description']+"</td>";
        
        if(stage_result['result']==="Passed"){
            test_table_html = test_table_html +
                "<td colspan='2'>Passed</td></tr>";
        }else{
            test_table_html = test_table_html +
                "<td colspan='2'>Failed</td></tr>";
        }
        test_table_html += 
            "<tr style='display:none;' id='"+stage_name+"r'>"+
                "<td colspan='3'>"+
                    "<b>Criteria</b>"+
                    "<div class='ui bulleted list'>";
        for(let criteria in stage_result['criteria']){
            test_table_html+="<div class='item'>"+criteria+": "+stage_result['criteria'][criteria]+"</div>";
        }
        test_table_html +=
                    "</div>"+
                "</td>"+
                "<td colspan='3'>"+ 
                    "<div class='ui bulleted list'>"+
                        "<div class='item'>Value: "+stage_result['val']+"</div>"+
                        "<div class='item'>Run time: "+stage_result['runtime']+"ms</div>"+
                    "</div>"+
                "</td>"+
            "</tr>"+
            "<tr style='display:none;' id='"+stage_name+"e'>"+
                "<td colspan='6'>"+
                    stage_result['error']+
                "</td>"+
            "</tr>";
        
        return test_table_html;
    }
    
});