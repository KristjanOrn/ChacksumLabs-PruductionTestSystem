### Production Management System ###
The purpose of this system is to provide the serveses needed to manage the production information of the devices and the tools needed to test the devices

## Main features are ##

* Database of device information
  * PCB test results
  * Device test results
  * Device lifecycle tracking, example
    * Delivered
    * In storage
    * Faulty
    * Recalled
  * Date of manufacturing, delivery
  * Hardware and fimeware versions
  * Device Serial number
* Device database search tool
* Device hardware test tool
  * configureable test runner with yaml scripts
  * Config editor
  * Test config version control
  * Test runner in browser with multable serial connections


## Development

You can set up a development environment with the following commands. First you need to set up a virtual environment.

For linux:

    sudo apt update
    sudo apt install python3-venv

Now you can create and enter a virtual environment

    python3 -m venv env
    source env/bin/activate

Now you can install dependencies

    pip3 install -r requirements.txt

Before we can run the server you need to setup the database

    python3 manage.py makemigrations scanning
    python3 manage.py makemigrations testing
    python3 manage.py makemigrations users

Create a super user to log in to the application and manage the database with the admin portal

    python3 manage.py createsuperuser

You can now run the development server and test the application

    python3 manage.py runserver

Open the web app in the browser at 

    localhost:8000

or for the admin portal

    localhost:8000/admin

## Test Runner ##
To run a test connect the requiered equipment and device to the computer and press the connect button and selecting the requiered devices from the menu. Next select a device type from the drop down menu and press Run Test button. The test should start and the results should apear one by one. Make sure that there are device types and test configs registered in the database with the admin portal othervyse you will not be able to run the tests. Use the admin portal to create a device type and test config (config mangaer is still under development). You can fine example test config in the testing app directory called "test_config_example.yml" and a template explaining the config called "test_config_template.yml".

![Test runner page](./images/test-runner.png)
![Test runner with test results](./images/running-tesst.png)


## Database ##
The database is designe with scalabilaty in minde. All selectable parameters are stored 
in there own table and referance where thay are selected. 

![PMS Databae design](./images/PMS-database.jpg)

## Config Manager ##
The configuration manager is used to create and edit test configerations. The figures below shows the 
config manager UI and the functional flow of the config manager.

![Config Manager UI](./images/config-manager.jpg)
![Config Manager UI Flow](./images/Config-manager-UI-flow.jpg)