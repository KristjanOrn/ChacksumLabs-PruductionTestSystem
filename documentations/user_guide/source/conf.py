# Configuration file for the Sphinx documentation builder.
#
# For the full list of built-in configuration values, see the documentation:
# https://www.sphinx-doc.org/en/master/usage/configuration.html

# -- Project information -----------------------------------------------------
# https://www.sphinx-doc.org/en/master/usage/configuration.html#project-information

project = 'Checksum Labs User Guide'
copyright = '2025, Checksum Labs'
author = 'Checksum Labs Team'

# -- General configuration ---------------------------------------------------
# https://www.sphinx-doc.org/en/master/usage/configuration.html#general-configuration

extensions = [
    "sphinx_rtd_theme",
]

templates_path = ['_templates']
exclude_patterns = [
    'test_runner.rst',
    'device_list.rst',
    'test_list.rst',
    'config_manager.rst',
    'device_manager.rst',
    'user_profile.rst',
    'test_config.rst',
    'device_connections.rst'
]



# -- Options for HTML output -------------------------------------------------
# https://www.sphinx-doc.org/en/master/usage/configuration.html#options-for-html-output

html_theme = 'sphinx_rtd_theme'
html_static_path = ['_static']
